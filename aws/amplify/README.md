# AWS Amplify Hosting Setup

1. Open **AWS Amplify Console** -> **Host web app**.
2. Connect your repository containing `KIIT-ShareRide`.
3. Amplify automatically picks up `aws/amplify/amplify.yml` (`appRoot: frontend`).
4. Add the following **Environment Variables** in Amplify Console -> App Settings -> Environment variables:
   - `VITE_APP_MODE=aws`
   - `VITE_AWS_REGION=ap-south-1`
   - `VITE_API_BASE_URL=https://<api-id>.execute-api.ap-south-1.amazonaws.com/prod/api`
   - `VITE_COGNITO_USER_POOL_ID=<your-user-pool-id>`
   - `VITE_COGNITO_CLIENT_ID=<your-app-client-id>`
5. Add a SPA rewrite rule in Amplify Console -> Rewrites and redirects:
   - Source: `</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json)$)([^.]+$)/>`
   - Target: `/index.html`
   - Type: `200 (Rewrite)`
