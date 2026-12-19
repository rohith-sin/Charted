# Charted: voiceover for the demo video

Matches `charted-demo-highlight.mp4` and covers the four points the submission asks for: about the
project, tech stack and architecture, how we used AWS, and learning and growth. About 2:50 at a
relaxed pace (150 words a minute). Check the final video is **under 3:00**.

| Section | On screen | ≈ Time | Voiceover |
| --- | --- | --- | --- |
| About the project | Welcome slides, sign-in | 0:00 | India has thousands of places worth seeing, and most of us have been to a handful. Charted turns travelling India into a game: a 3D map of real places that stay hidden until you physically go there and discover them. |
| Tech stack and architecture | Globe: spin, zoom into India | 0:25 | Charted is a React and TypeScript progressive web app, with MapLibre rendering the 3D globe. The backend is fully serverless, defined in code with AWS Amplify Gen 2. |
| Features | Search, filters, Explore and the consent sheet | 0:45 | You can search places and filter by state, category or what you've visited. Tap Explore and Charted explains exactly how your location is used. Undiscovered places appear only as search areas, never exact locations. |
| Discovery | Simulate Discovery, walk, celebration | 1:05 | We can't travel during a recording, so this is our clearly labelled demo simulation. As you approach, the distance counts down. Arrive, and the fog clears: the place is revealed, a stamp is inked into your passport, XP counts up, and a badge unlocks. |
| How we used AWS | Discoveries, Passport, Achievements | 1:35 | Sign-in runs on Amazon Cognito. The app talks to AWS AppSync over GraphQL. Every discovery is verified on the server by AWS Lambda: your position is checked against the place's radius and accuracy, then thrown away, never stored. Stamps, XP and badges live in Amazon DynamoDB. The map comes from Amazon Location Service, and everything is hosted on AWS Amplify Hosting. |
| More features | Profile, Share, Charted Wrapped | 2:05 | Every explorer gets a travel passport with progress for all 36 states and union territories, a public profile they control, and Charted Wrapped, a yearly recap of their travels to share. |
| Learning and growth | Back on the map | 2:30 | Our biggest lesson was keeping hidden places truly hidden. The app never receives a place's details until you've actually found it, and that shaped our whole architecture. Charted: explore India, one discovery at a time. |

Tips: leave the first second of each scene silent so the tap lands before the line starts. Real
discoveries are verified on the server; say so whenever the demo simulation is on screen.
