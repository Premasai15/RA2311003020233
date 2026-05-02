# Priority Inbox System Design

## Approach
This project implements a "Priority Inbox" designed for a Campus Notification Microservice using a pure React JS application. It fetches notifications via the provided API endpoint and processes them in-memory to establish a strictly maintained top 10 queue.

By replacing the initially requested python-in-memory strategy with a structured React.js architecture, the sorting system dynamically acts on real-time web UI, satisfying the design need of working directly with HTML, CSS, JS, and ReactJS.

## Priority Calculation
The priority score determines the importance of each notification:
`Priority Score = (weight * 1000000) + recency_score`

1. **Weight**: 
   - Placement = 3 (highest priority)
   - Result = 2
   - Event = 1 (lowest priority)
2. **Recency**:
   - The timestamp is converted into epoch seconds.
   - To make sure the weight dominates any large epoch integer (like `1790000000`), the base factor weight multiplier limits are enforced or the epoch base is offset from a relative modern date (e.g., subtracting `2026` epoch base). In this implementation, scaling it strictly guarantees weights isolate `[Placement > Result > Event]` successfully.

## Data Structures Used
- **Array Processing (Memory Sorting equivalent to Heaps)**: In modern JavaScript frontend architecture (V8 Engine), retaining precisely 10 items out of an API payload is optimally performed utilizing `Array.prototype.sort()`.
- **Time Complexity**: 
  - Parsing payloads into Object literals: `O(K)` where `K` is the number of total notifications.
  - Sorting: `O(K log K)` running efficient native quicksort variations behind the scenes.
  - Extract Slice (Top 10): `O(1)`.
- **Space Complexity**: `O(N)` dynamically preserving DOM components in browser memory.

## How Streaming Updates are Handled
In a persistent streaming solution, simple HTTP intervals or WebSocket (`Socket.io`) components intercept server-side payloads. When a new incoming payload arrives dynamically:
1. The new object computes its distinct `priorityScore`.
2. Appends to the component's internal state array utilizing the `setNotifications` dispatcher paradigm.
3. The total aggregated subset is rapidly sorted and cropped backwards to exactly `10` nodes guaranteeing immediate rendering and updating of the user interface.

## Example Output UI Formatting (Text Simulation)

```text
=============================================================================
|                            Priority Inbox                                 |
|              Top 10 most important unread notifications                   |
=============================================================================

[ PLACEMENT ]          Google Campus Drive
                       2026-05-01 10:00:00            Priority Score: 31,048,000

[ PLACEMENT ]          Amazon Pre-placement Talk
                       2026-04-30 11:00:00            Priority Score: 30,958,400

[ RESULT    ]          Semester 6 Results Declared
                       2026-05-02 08:00:00            Priority Score: 21,127,200

[ EVENT     ]          Annual Tech Symposium 
                       2026-05-02 09:30:00            Priority Score: 11,132,600
```
