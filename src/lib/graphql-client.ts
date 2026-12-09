import axios, { AxiosError } from "axios";
import { useAuthStore } from "@/stores/auth-store";
import type {
  AuthPayload,
  GraphQLErrorItem,
  GraphQLResponse,
} from "@/types/api";
import { clientEnv } from "@/lib/env";
import { parseRetryAfter, retrySecondsFromDetails } from "@/lib/retry-after";
import {
  assertMutationAllowed,
  useConnectivityStore,
} from "@/stores/connectivity-store";

const refreshMutation = `
  mutation RefreshToken {
    refreshToken {
      accessToken
      user { id email firstName lastName avatarUrl role status }
      emailDeliveryStatus
    }
  }
`;

export class GraphQLRequestError extends Error {
  constructor(
    message: string,
    public readonly errors: GraphQLErrorItem[] = [],
    public readonly statusCode?: number,
    public readonly requestId?: string,
    private readonly retryAfterHeader?: number,
  ) {
    super(message);
    this.name = "GraphQLRequestError";
  }

  get isRateLimited() {
    return this.statusCode === 429 || this.errors.some(
      ({ extensions }) => extensions?.code === "TOO_MANY_REQUESTS" || extensions?.statusCode === 429,
    );
  }

  get retryAfterSeconds() {
    if (!this.isRateLimited) return undefined;
    const hints = this.errors.flatMap(({ extensions }) => {
      if (extensions?.code !== "TOO_MANY_REQUESTS" && extensions?.statusCode !== 429) return [];
      const seconds = retrySecondsFromDetails(extensions.details);
      return seconds === undefined ? [] : [seconds];
    });
    return Math.max(this.retryAfterHeader ?? 0, ...hints) || undefined;
  }

  get isAuthenticationError() {
    return this.statusCode === 401 ||
      this.errors.some((item) =>
        item.extensions?.code === "UNAUTHENTICATED" ||
        item.extensions?.statusCode === 401
      );
  }
}

interface GraphQLRequestOptions {
  variables?: Record<string, unknown>;
  accessToken?: string | null;
  retryAuthentication?: boolean;
  signal?: AbortSignal;
  idempotencyKey?: string;
  operationName?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getRequestId(headers: unknown): string | undefined {
  if (!isRecord(headers)) return undefined;
  const value = headers["x-request-id"] ?? headers["X-Request-Id"];
  return typeof value === "string" && /^[a-zA-Z0-9-]{1,128}$/.test(value)
    ? value
    : undefined;
}

function getRetryAfter(headers: unknown): number | undefined {
  return isRecord(headers) ? parseRetryAfter(headers["retry-after"] ?? headers["Retry-After"]) : undefined;
}

function parseErrorResponse(data: unknown): {
  message: string | null;
  errors: GraphQLErrorItem[];
} {
  if (!isRecord(data)) return { message: null, errors: [] };

  const errors = Array.isArray(data.errors)
    ? data.errors.flatMap((item): GraphQLErrorItem[] => {
      if (!isRecord(item) || typeof item.message !== "string") return [];
      const ext = isRecord(item.extensions) ? item.extensions : undefined;
      return [{
        message: item.message,
        ...(ext && { extensions: {
          code: typeof ext.code === "string" ? ext.code : undefined,
          statusCode: typeof ext.statusCode === "number" ? ext.statusCode : undefined,
          details: ext.details,
        } }),
      }];
    })
    : [];
  const message = errors[0]?.message ??
    (typeof data.message === "string" ? data.message : null);

  return { message, errors };
}

async function rawGraphQLRequest<TData>(
  query: string,
  options: GraphQLRequestOptions = {},
): Promise<TData> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }
  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey;
  }

  try {
    const response = await axios.post<GraphQLResponse<TData>>(
      clientEnv.graphqlUrl,
      {
        query,
        variables: options.variables,
        ...(options.operationName && { operationName: options.operationName }),
      },
      {
        headers,
        withCredentials: true,
        signal: options.signal,
        timeout: 15_000,
      },
    );

    useConnectivityStore.getState().setBackendReachable(true);
    if (response.data.errors?.length) {
      throw new GraphQLRequestError(
        response.data.errors[0]?.message ?? "The request could not be completed.",
        response.data.errors,
        response.data.errors[0]?.extensions?.statusCode,
        getRequestId(response.headers),
        getRetryAfter(response.headers),
      );
    }
    if (response.data.data == null) {
      throw new GraphQLRequestError(
        "The server returned no GraphQL data.",
        [],
        undefined,
        getRequestId(response.headers),
      );
    }

    return response.data.data;
  } catch (error) {
    if (error instanceof GraphQLRequestError) throw error;
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<unknown>;
      const status = axiosError.response?.status;
      if (status === undefined || status >= 500) {
        useConnectivityStore.getState().setBackendReachable(false);
      } else {
        useConnectivityStore.getState().setBackendReachable(true);
      }
      const { message: responseMessage, errors } = parseErrorResponse(axiosError.response?.data);
      const operation = options.operationName ? ` (${options.operationName})` : "";
      const message = responseMessage
        ? `${responseMessage}${status === undefined ? "" : operation}`
        : status
          ? `The API request failed with status ${status}${operation}.`
          : null;
      const fallbackMessage = message ??
        (status
          ? `The API request failed with status ${status}.`
          : "Unable to reach the API. Check the API URL and network connection.");
      throw new GraphQLRequestError(
        fallbackMessage,
        errors,
        status,
        getRequestId(axiosError.response?.headers),
        getRetryAfter(axiosError.response?.headers),
      );
    }
    throw error;
  }
}

let refreshPromise: Promise<AuthPayload> | null = null;

export function refreshAccessToken(): Promise<AuthPayload> {
  if (!refreshPromise) {
    refreshPromise = rawGraphQLRequest<{ refreshToken: AuthPayload }>(
      refreshMutation,
      { accessToken: null, retryAuthentication: false },
    )
      .then((result) => result.refreshToken)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function graphqlRequest<TData>(
  query: string,
  options: GraphQLRequestOptions = {},
): Promise<TData> {
  const isMutation = /^\s*mutation\b/i.test(query);
  if (isMutation) assertMutationAllowed();

  const accessToken = options.accessToken === undefined
    ? useAuthStore.getState().accessToken
    : options.accessToken;

  try {
    return await rawGraphQLRequest<TData>(query, { ...options, accessToken });
  } catch (error) {
    if (
      !(error instanceof GraphQLRequestError) ||
      !error.isAuthenticationError ||
      options.retryAuthentication === false
    ) {
      throw error;
    }

    let refreshed: AuthPayload;
    try {
      refreshed = await refreshAccessToken();
    } catch (refreshError) {
      if (
        refreshError instanceof GraphQLRequestError &&
        refreshError.isAuthenticationError
      ) {
        useAuthStore.getState().clearAuth();
        throw error;
      }
      throw refreshError;
    }

    useAuthStore.getState().setAccessToken(refreshed.accessToken);
    if (isMutation && !options.idempotencyKey) {
      throw error;
    }
    return rawGraphQLRequest<TData>(query, {
      ...options,
      accessToken: refreshed.accessToken,
      retryAuthentication: false,
    });
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof GraphQLRequestError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}
