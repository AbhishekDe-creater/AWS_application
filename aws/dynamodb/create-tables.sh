#!/usr/bin/env bash
set -euo pipefail

REGION="${AWS_REGION:-ap-south-1}"

echo "Creating DynamoDB tables in region: $REGION"

aws dynamodb create-table \
  --region "$REGION" \
  --table-name KIIT_ShareRide_Users \
  --billing-mode PAY_PER_REQUEST \
  --attribute-definitions AttributeName=userId,AttributeType=S AttributeName=email,AttributeType=S \
  --key-schema AttributeName=userId,KeyType=HASH \
  --global-secondary-indexes '[{"IndexName":"EmailIndex","KeySchema":[{"AttributeName":"email","KeyType":"HASH"}],"Projection":{"ProjectionType":"ALL"}}]'

aws dynamodb create-table \
  --region "$REGION" \
  --table-name KIIT_ShareRide_Rides \
  --billing-mode PAY_PER_REQUEST \
  --attribute-definitions AttributeName=rideId,AttributeType=S AttributeName=driverId,AttributeType=S AttributeName=status,AttributeType=S AttributeName=departureTime,AttributeType=S \
  --key-schema AttributeName=rideId,KeyType=HASH \
  --global-secondary-indexes '[
    {"IndexName":"DriverIndex","KeySchema":[{"AttributeName":"driverId","KeyType":"HASH"},{"AttributeName":"departureTime","KeyType":"RANGE"}],"Projection":{"ProjectionType":"ALL"}},
    {"IndexName":"StatusDepartureIndex","KeySchema":[{"AttributeName":"status","KeyType":"HASH"},{"AttributeName":"departureTime","KeyType":"RANGE"}],"Projection":{"ProjectionType":"ALL"}}
  ]'

aws dynamodb create-table \
  --region "$REGION" \
  --table-name KIIT_ShareRide_Bookings \
  --billing-mode PAY_PER_REQUEST \
  --attribute-definitions AttributeName=bookingId,AttributeType=S AttributeName=rideId,AttributeType=S AttributeName=passengerId,AttributeType=S AttributeName=createdAt,AttributeType=S \
  --key-schema AttributeName=bookingId,KeyType=HASH \
  --global-secondary-indexes '[
    {"IndexName":"RideBookingsIndex","KeySchema":[{"AttributeName":"rideId","KeyType":"HASH"},{"AttributeName":"createdAt","KeyType":"RANGE"}],"Projection":{"ProjectionType":"ALL"}},
    {"IndexName":"PassengerBookingsIndex","KeySchema":[{"AttributeName":"passengerId","KeyType":"HASH"},{"AttributeName":"createdAt","KeyType":"RANGE"}],"Projection":{"ProjectionType":"ALL"}}
  ]'

aws dynamodb create-table \
  --region "$REGION" \
  --table-name KIIT_ShareRide_Reports \
  --billing-mode PAY_PER_REQUEST \
  --attribute-definitions AttributeName=reportId,AttributeType=S AttributeName=reporterId,AttributeType=S AttributeName=createdAt,AttributeType=S \
  --key-schema AttributeName=reportId,KeyType=HASH \
  --global-secondary-indexes '[{"IndexName":"ReporterIndex","KeySchema":[{"AttributeName":"reporterId","KeyType":"HASH"},{"AttributeName":"createdAt","KeyType":"RANGE"}],"Projection":{"ProjectionType":"ALL"}}]'

aws dynamodb create-table \
  --region "$REGION" \
  --table-name KIIT_ShareRide_Trips \
  --billing-mode PAY_PER_REQUEST \
  --attribute-definitions AttributeName=tripId,AttributeType=S AttributeName=driverId,AttributeType=S AttributeName=rideId,AttributeType=S AttributeName=departureTime,AttributeType=S \
  --key-schema AttributeName=tripId,KeyType=HASH \
  --global-secondary-indexes '[
    {"IndexName":"DriverTripsIndex","KeySchema":[{"AttributeName":"driverId","KeyType":"HASH"},{"AttributeName":"departureTime","KeyType":"RANGE"}],"Projection":{"ProjectionType":"ALL"}},
    {"IndexName":"RideTripIndex","KeySchema":[{"AttributeName":"rideId","KeyType":"HASH"}],"Projection":{"ProjectionType":"ALL"}}
  ]'

aws dynamodb create-table \
  --region "$REGION" \
  --table-name KIIT_ShareRide_Notifications \
  --billing-mode PAY_PER_REQUEST \
  --attribute-definitions AttributeName=userId,AttributeType=S AttributeName=notificationId,AttributeType=S \
  --key-schema AttributeName=userId,KeyType=HASH AttributeName=notificationId,KeyType=RANGE

echo "All 6 KIIT ShareRide DynamoDB tables created."
