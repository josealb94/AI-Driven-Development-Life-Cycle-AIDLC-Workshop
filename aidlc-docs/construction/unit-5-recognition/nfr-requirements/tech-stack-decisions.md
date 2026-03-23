# Tech Stack Decisions — Unit 5: Recognition

## Inherited
All infrastructure, runtime, validation, and auth decisions carry forward from Units 0–4.

## Unit 5 Specific

### Awards Table Key Design
- PK: `cycleId`, SK: `awardId` (UUID)
- Allows efficient query of all awards for a cycle (check if already awarded, list winners)
- GSI on `recipientId` for user profile badge display

### No New npm Packages
- All required packages already installed

### Lambda Memory
- `RecognitionFunction`: 256 MB (reads from multiple tables, creates batch award records)
