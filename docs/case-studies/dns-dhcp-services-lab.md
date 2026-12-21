# Separating DNS and DHCP faults

## Project Summary
I set up a lab where students used a failed page load to work out whether a computer had lost its network settings or could not look up a name.

## Work Context
Pures College of Technology · IT Systems Support and Computer Instructor · Jan. 2024 - Aug. 2025. I used a browser error to show students how two different network faults can produce the same symptom.

## Checking the address
We looked at the client’s DHCP lease and compared its IP address, gateway and DNS server with a working computer on the same network.

## In the lab
Students test a known host by IP address, then ask the configured DNS server to resolve its name. If the address works but the lookup fails, they check the resolver settings and repeat the original request in the browser.

## A closer look
A lease can still be valid after the DNS server becomes unavailable. In the lab, keep the address and gateway fixed, change just the resolver and repeat the lookup. That isolates the name service from the address assignment.
