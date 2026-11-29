import { ManagedPolicy, OidcProviderNative, OpenIdConnectPrincipal, Role } from 'aws-cdk-lib/aws-iam';
import { CfnOutput, Duration, Stack, StackProps } from 'aws-cdk-lib/core';
import { Construct } from 'constructs';

const REPO_LIST: { owner: string, repo: string, filter?: string, subject?: string }[] = [
  {
    owner: "marciocadev",
    repo: "openid-connect-cdk",
  },
  {
    owner: "marciocadev",
    repo: "aws-apigateway-lambda-cdk",
  },
  {
    owner: "marciocadev",
    repo: "aws-apigateway-dynamodb-cdk",
  },
  {
    owner: "marciocadev",
    repo: "archcode",
    // This repository uses GitHub's immutable OIDC subject, so the claim
    // carries the owner and repository ids instead of the repository name.
    subject: "repo:marciocadev@67694075/archcode@1477013355:*",
  },
];

export class OpenidConnectCdkStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const gitHubDomain = "token.actions.githubusercontent.com";
    const gitHubOidcProvider = new OidcProviderNative(this, "GitHubOidcProvider", {
      url: `https://${gitHubDomain}`,
      clientIds: ["sts.amazonaws.com"],
      thumbprints: ["2b18947a6a9fc7764fd8b5fb18a863b0c6dac24f"],
      oidcProviderName: "GithubOidcProvider",
    });

    const repoSub = REPO_LIST.map(
      (r) => r.subject ?? `repo:${r.owner}/${r.repo}:${r.filter ?? '*'}`
    );

    const oidcRole = new Role(this, "GitHubOidcRole", {
      roleName: "GitHubOidcRole",
      assumedBy: new OpenIdConnectPrincipal(gitHubOidcProvider, {
        StringEquals: {
          [`${gitHubDomain}:aud`]: ['sts.amazonaws.com']
        },
        StringLike: {
          [`${gitHubDomain}:sub`]: repoSub,
        },
      }),
      managedPolicies: [
        ManagedPolicy.fromAwsManagedPolicyName('AdministratorAccess')
      ],
      maxSessionDuration: Duration.hours(1),
    });

    new CfnOutput(this, 'GithubOidcRoleOutput', {
      value: oidcRole.roleArn,
      exportName: 'GithubOidcRoleArn',
    });
  }
}
