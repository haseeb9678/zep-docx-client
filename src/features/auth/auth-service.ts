import { graphqlRequest } from "@/lib/graphql-client";
import type {
  AuthChallengePayload,
  AuthIdentity,
  AuthPayload,
  AuthSession,
} from "@/types/api";
import type {
  ChangePasswordFormValues,
  LoginFormValues,
  SignupFormValues,
} from "@/features/auth/schemas";

const AUTH_USER_FIELDS = `
  user { id email firstName lastName avatarUrl role status }
`;

const LOGIN = `
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      challengeId
      emailDeliveryStatus
    }
  }
`;

const REGISTER = `
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      challengeId
      emailDeliveryStatus
    }
  }
`;

const VERIFY_AUTH_OTP = `
  mutation VerifyAuthOtp($challengeId: ID!, $code: String!) {
    verifyAuthOtp(challengeId: $challengeId, code: $code) {
      accessToken
      emailDeliveryStatus
      ${AUTH_USER_FIELDS}
    }
  }
`;

export const authService = {
  async login(input: LoginFormValues): Promise<AuthChallengePayload> {
    const result = await graphqlRequest<{ login: AuthChallengePayload }>(LOGIN, {
      variables: { input },
      accessToken: null,
      retryAuthentication: false,
    });
    return result.login;
  },

  async register(input: SignupFormValues): Promise<AuthChallengePayload> {
    const registration = {
      firstName: input.firstName,
      lastName: input.lastName?.trim() || undefined,
      email: input.email,
      password: input.password,
    };
    const result = await graphqlRequest<{ register: AuthChallengePayload }>(REGISTER, {
      variables: { input: registration },
      accessToken: null,
      retryAuthentication: false,
    });
    return result.register;
  },

  async verifyAuthOtp(challengeId: string, code: string): Promise<AuthPayload> {
    const result = await graphqlRequest<{ verifyAuthOtp: AuthPayload }>(VERIFY_AUTH_OTP, {
      variables: { challengeId, code },
      accessToken: null,
      retryAuthentication: false,
    });
    return result.verifyAuthOtp;
  },

  async resendAuthOtp(challengeId: string): Promise<AuthChallengePayload> {
    const result = await graphqlRequest<{ resendAuthOtp: AuthChallengePayload }>(
      "mutation ResendAuthOtp($challengeId: ID!) { resendAuthOtp(challengeId: $challengeId) { challengeId emailDeliveryStatus } }",
      {
        variables: { challengeId },
        accessToken: null,
        retryAuthentication: false,
      },
    );
    return result.resendAuthOtp;
  },

  async logout(): Promise<boolean> {
    const result = await graphqlRequest<{ logout: boolean }>(
      "mutation Logout { logout }",
    );
    return result.logout;
  },

  async forgotPassword(email: string): Promise<string> {
    const result = await graphqlRequest<{ forgotPassword: string }>(
      "mutation ForgotPassword($email: String!) { forgotPassword(email: $email) }",
      {
        variables: { email },
        accessToken: null,
        retryAuthentication: false,
      },
    );
    return result.forgotPassword;
  },

  async resetPassword(token: string, newPassword: string): Promise<boolean> {
    const result = await graphqlRequest<{ resetPassword: boolean }>(
      `mutation ResetPassword($input: ResetPasswordInput!) {
        resetPassword(input: $input)
      }`,
      {
        variables: { input: { token, newPassword } },
        accessToken: null,
        retryAuthentication: false,
      },
    );
    return result.resetPassword;
  },

  async verifyEmail(token: string): Promise<boolean> {
    const result = await graphqlRequest<{ verifyEmail: boolean }>(
      "mutation VerifyEmail($token: String!) { verifyEmail(token: $token) }",
      {
        variables: { token },
        accessToken: null,
        retryAuthentication: false,
      },
    );
    return result.verifyEmail;
  },

  async resendVerificationEmail(): Promise<boolean> {
    const result = await graphqlRequest<{ resendVerificationEmail: boolean }>(
      "mutation ResendVerificationEmail { resendVerificationEmail }",
    );
    return result.resendVerificationEmail;
  },

  async changePassword(input: ChangePasswordFormValues): Promise<boolean> {
    const result = await graphqlRequest<{ changePassword: boolean }>(
      `mutation ChangePassword($input: ChangePasswordInput!) {
        changePassword(input: $input)
      }`,
      {
        variables: {
          input: {
            currentPassword: input.currentPassword,
            newPassword: input.newPassword,
          },
        },
      },
    );
    return result.changePassword;
  },

  async getSessions(): Promise<AuthSession[]> {
    const result = await graphqlRequest<{ mySessions: AuthSession[] }>(
      "query MySessions { mySessions { id ipAddress userAgent createdAt expiresAt } }",
    );
    return result.mySessions;
  },

  async revokeSession(sessionId: string): Promise<boolean> {
    const result = await graphqlRequest<{ revokeSession: boolean }>(
      "mutation RevokeSession($sessionId: ID!) { revokeSession(sessionId: $sessionId) }",
      { variables: { sessionId } },
    );
    return result.revokeSession;
  },

  async getIdentities(): Promise<AuthIdentity[]> {
    const result = await graphqlRequest<{ myAuthIdentities: AuthIdentity[] }>(
      "query MyAuthIdentities { myAuthIdentities { id provider createdAt } }",
    );
    return result.myAuthIdentities;
  },

  async unlinkIdentity(provider: string): Promise<boolean> {
    const result = await graphqlRequest<{ unlinkIdentity: boolean }>(
      "mutation UnlinkIdentity($provider: String!) { unlinkIdentity(provider: $provider) }",
      { variables: { provider } },
    );
    return result.unlinkIdentity;
  },
};
