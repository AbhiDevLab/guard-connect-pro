<p align="center">
  <img src="./src/assets/logo.png" alt="GetAGuards logo" width="160" height="160">
</p>

<h1 align="center">GetAGuards</h1>

<p align="center">
  <strong>Book a security guard and stay connected throughout the shift.</strong>
</p>

<p align="center">
  Events &nbsp;·&nbsp; Residential &nbsp;·&nbsp; Commercial &nbsp;·&nbsp; Personal protection
</p>

<p align="center">
  <a href="#booking-a-guard">Booking a guard</a> &nbsp;·&nbsp;
  <a href="#a-shift-in-practice">A shift in practice</a> &nbsp;·&nbsp;
  <a href="#live-tracking-and-sos">Live tracking and SOS</a> &nbsp;·&nbsp;
  <a href="#inside-the-project">Inside the project</a>
</p>

---

GetAGuards is an on-demand security platform with two dashboards. **Clients** compare guard profiles, read reviews and book coverage. **Guards** choose jobs, log patrols and report incidents. Each booking has its own chat, so both sides can find meeting points, access instructions and last-minute changes in one place.

## Booking a guard

Clients enter the location, date, start time and duration, then add any site instructions. They can **request a preferred guard** or **post an open job** for the first available guard to claim.

```mermaid
flowchart LR
    booking["Booking"] --> direct["Direct request"]
    booking --> openJob["Open job"]
    direct -->|Accepted| pay["Client pays"]
    direct -->|Declined| openJob
    openJob -->|Claimed| pay
    pay -->|Verified| done["Confirmed"]
    classDef choice fill:#E7F2F5,stroke:#176078,color:#123B4C
    classDef waiting fill:#FFF4D6,stroke:#CC8812,color:#674000
    classDef confirmed fill:#DBF5E9,stroke:#27805E,color:#124D3B
    class direct,openJob choice
    class pay waiting
    class done confirmed
```

If the preferred guard declines, the job opens to other guards automatically. The client only pays once a guard takes the job.

## A shift in practice

> **Example shift · Friday, 6–10 PM**
>
> An event organizer needs a guard at the main entrance while guests arrive, then on patrol around the parking area.

| When | The organizer | The guard |
| --- | --- | --- |
| **Before** | Requests a favorite guard, then pays once the guard accepts. | Accepts the shift and agrees on a meeting point in chat. |
| **6 PM** | Checks the guard’s location on the live map. | Checks in, starts location sharing and adds the side gate as a checkpoint. |
| **8 PM** | Gets an alert about a broken latch and redirects guests to the main entrance. | Spots the damage on patrol and files a report with a photo of the side gate. |
| **Wrap-up** | Leaves a review in **Service History** once the booking is complete. | Checks out at 10 PM and sees the hours worked in **My Shifts**. |

## Live tracking and SOS

- **Location updates.** Guards control when they share their location. The map shows the last update time and turns the marker amber when a location is more than two minutes old.
- **Incident reports.** Guards can record the type, severity and location of an incident with up to five photos. Reports linked to a booking trigger an alert for that client.
- **SOS.** On either dashboard, SOS records an alert immediately and starts a 10-second countdown. Users can cancel the countdown or choose to call sooner. Client SOS can also reach saved emergency contacts by phone and SMS.

## Inside the project

The web app uses **React**, **TypeScript** and **Tailwind CSS**, with **Capacitor** for mobile. **Supabase** handles sign-in, data storage and live updates. **Mapbox** powers the tracking map, **Stripe** handles checkout and **Twilio** delivers calls and texts to emergency contacts.

<details>
<summary><strong>Explore the code by feature</strong></summary>

| Feature | Where to look |
| --- | --- |
| Two views of the same booking | [Client dashboard](./src/pages/ClientDashboard.tsx) · [Guard dashboard](./src/pages/GuardDashboard.tsx) |
| Direct requests and open jobs | [Create a booking](./src/hooks/useBookings.ts) · [Accept, decline or claim](./src/hooks/useGuardBookingRequests.ts) |
| Live location sharing | [Guard GPS updates](./src/hooks/useGPSTracking.ts) · [Client map](./src/pages/LiveTracking.tsx) |
| On-site activity | [Shift records](./src/hooks/useShifts.ts) · [Patrol checkpoints](./src/pages/GuardPatrol.tsx) · [Incident reports](./src/hooks/useIncidents.ts) |
| Communication | [Booking messages](./src/hooks/useBookingMessages.ts) · [Client SOS](./src/hooks/useClientSOS.ts) · [Guard SOS](./src/hooks/useGuardSOS.ts) |

</details>
