# Amazon S3 Static Website Hosting Guide

1. Build the frontend bundle:
   ```bash
   cd frontend
   npm run build
   ```
2. Create and configure an S3 bucket (or deploy via SAM `aws/lambda/template.yaml`):
   ```bash
   aws s3 mb s3://kiit-shareride-frontend --region ap-south-1
   aws s3 website s3://kiit-shareride-frontend --index-document index.html --error-document index.html
   ```
3. Sync the built assets:
   ```bash
   aws s3 sync dist/ s3://kiit-shareride-frontend --delete
   ```
