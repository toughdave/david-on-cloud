# Tracing a route between lab networks

## Project Summary
I taught students to trace traffic in both directions across simulated networks and spot why a request could reach a site without a reply getting back.

## Work Context
Pures College of Technology · IT Systems Support and Computer Instructor · Jan. 2024 - Aug. 2025. I used a simulated network to teach students how to separate a local connection fault from a routing problem between sites.

## Following the reply
We checked the client address and local gateway first. Then we traced the route to the remote network and looked for a path back to the original subnet. A missing return route can make a reachable device appear offline.

## In the lab
In the VPN exercise, students check the simulated tunnel’s status and which networks it includes. They repeat the connection test in both directions.

## A closer look
In the simulator, remove the return route at one site and trace the request from the other. The packet can arrive while the sender times out. Restore the route and repeat the test from each end before investigating a tunnel setting.
