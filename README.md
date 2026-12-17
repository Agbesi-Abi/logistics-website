# ParcelLane

A Lajjertek dispatch prototype for a Greater Accra courier team. Search by parcel ID, review rider workloads, and follow each delivery from booking to handoff.

![ParcelLane dashboard with weekly pickup requests and rider workload](docs/overview.jpg)

## Run locally

Use Node 24 with npm.

```sh
npm ci
npm run build
npm test
npm start
```

Open http://127.0.0.1:3310. Choose New delivery, enter sample details and select a rider or assign later. Confirm pickup and mark the parcel delivered. Search for the tracking ID to review its history.

React and Express use a local SQLite file called dispatch.sqlite. Set DB_FILE to change its location. The tests run in memory. The first launch seeds fictional orders. The weekly chart counts bookings in GMT. Delivered fees are the sum of quoted fees for completed deliveries, independent of payment.

This single-operator demo has no authentication, live GPS or payment processing. Keep it local and use fictional data only.

## Dispatch workflow

Use **Assign next** to open the oldest pending request. Available riders appear in order of active workload. In Riders, pause or resume new assignments without disrupting existing jobs.

Open a parcel and choose **Customer tracking view** for a read-only timeline. It checks for manual updates every ten seconds. The tracking response contains only the ID and timestamps. This local preview runs on the same machine as the dispatcher. The dispatch API has no authentication, so keep the app offline with respect to external users until access controls are added.

![Mobile tracking timeline](docs/tracking.jpg)
