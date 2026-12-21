# Restoring connectivity on a Cisco switch

## Project Summary
In my Catalyst 3850 lab, I corrected a switch interface address and brought VLAN 30 back up. I retested the connection after each change.

## Work Context
Pures College of Technology (2024–2025) and a personal lab (2026). I taught students to narrow down a connection problem before changing switch settings. I later recreated several faults with two endpoints and my own Catalyst 3850.

## Checking the endpoints
A failed ping gave me a symptom. I checked the host firewall and adapter sharing. Adjusting the firewall’s ICMP policy restored communication between the host and the switch.

## In the lab
In the physical lab, I corrected the VLAN 1 interface address to match the active subnet, brought VLAN 30 back up and checked DHCP bindings for conflicts with manual assignments. I repeated the original test after each change.

## A closer look
A blocked ping can point to the endpoint firewall, the switch or the network path. Checking local policy and adapter sharing helped isolate the host before I investigated the VLAN configuration.
