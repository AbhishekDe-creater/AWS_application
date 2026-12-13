# Project Overview — KIIT ShareRide

## Problem Statement
Every day, hundreds of students at **Kalinga Institute of Industrial Technology (KIIT), Bhubaneswar** commute between hostels, academic campuses (Campus 1–25), Patia Square, Nandankanan Road, Bhubaneswar Railway Station (Master Canteen), Biju Patnaik International Airport, and nearby hubs like Cuttack or Infocity. Many students book solo cabs, auto-rickshaws, or drive personal two-wheelers/cars with empty seats along identical routes at the exact same departure windows.

This results in:
- **High individual commuting costs** for students
- **Peak-hour traffic bottlenecks** around KIIT Road, Patia Square, and Campus gates
- **Unnecessary fuel consumption and CO₂ emissions**
- **Safety concerns** when sharing rides with unverified strangers

## Proposed Solution
**KIIT ShareRide** is a verified, university-exclusive smart carpooling platform built on a serverless **AWS cloud architecture**. Only students with verified `@kiit.ac.in` university credentials (enforced via **Amazon Cognito**) can offer or book rides.

### Key Objectives
1. **Verified Campus Trust**: Cognito Pre-SignUp Lambda validation ensures only `@kiit.ac.in` students join, displaying roll number, branch/year, and rider ratings.
2. **Intelligent Route & Time Matching**: Matches riders not only on exact origin/destination strings, but also via campus corridor waypoints, fuzzy location matching, and configurable departure time windows (±45 minutes).
3. **Concurrency-Safe Seat Booking**: Uses DynamoDB conditional updates to prevent overbooking when multiple students request the last available seat simultaneously.
4. **Instant Notifications**: Uses **Amazon SNS** to alert drivers immediately when a seat is requested and notify passengers when their request is accepted, rejected, or cancelled.
5. **Eco-Impact Tracking**: Estimates shared distance, cost saved per student (INR), and CO₂ avoided (kg) across completed rides.
