# Finding a VLAN mismatch

## Project Summary
I showed students how two computers with valid IP addresses could share a switch and still be unable to reach each other.

## Work Context
Pures College of Technology · IT Systems Support and Computer Instructor · Jan. 2024 - Aug. 2025. I taught students to follow a connection from the workstation through its switch port to the gateway.

## Finding the mismatch
We compared each computer’s IP address and subnet mask with the lab plan, then checked which VLAN its access port belonged to. A correct address could hide a port assigned to the wrong network.

## In the lab
The exercise starts with two devices on the same VLAN. If traffic crosses switches, students check that the trunk carries that VLAN. They repeat the local test before trying the gateway and a destination on another network.

## A closer look
Suppose two computers on the same switch cannot reach each other. If a working computer loses connectivity only when plugged into the suspect port, checking that port’s VLAN is a more useful next step than changing every client address.
