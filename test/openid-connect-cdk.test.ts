import { App } from 'aws-cdk-lib/core';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { OpenidConnectCdkStack } from '../lib/openid-connect-cdk-stack';

test('archcode can assume the GitHub OIDC role from release tags and main', () => {
  const app = new App();
  const stack = new OpenidConnectCdkStack(app, 'TestStack');
  const template = Template.fromStack(stack);

  template.hasResourceProperties('AWS::IAM::Role', {
    RoleName: 'GitHubOidcRole',
    AssumeRolePolicyDocument: {
      Statement: Match.arrayWith([
        Match.objectLike({
          Action: 'sts:AssumeRoleWithWebIdentity',
          Condition: {
            StringLike: {
              'token.actions.githubusercontent.com:sub': Match.arrayWith([
                'repo:marciocadev@67694075/archcode@1477013355:*',
              ]),
            },
          },
        }),
      ]),
    },
  });
});
