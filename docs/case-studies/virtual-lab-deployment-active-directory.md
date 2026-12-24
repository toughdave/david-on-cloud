# Resetting an Active Directory lab

## Project Summary
I built Windows Server and client labs that I could reset between classes, so students could practise joining a domain and testing account permissions.

## Work Context
Pures College of Technology · IT Systems Support and Computer Instructor · Jan. 2024 - Aug. 2025. I set up Windows Server and client virtual machines in VMware and VirtualBox for Active Directory exercises.

## Preparing a class
I checked virtual network settings and DNS before testing the domain join. A client could reach the server by IP address and still fail to find the domain if it queried the wrong DNS server.

## In the lab
I signed in with a standard test account and checked the permissions its group should have. I used the saved baseline to reset the machines and repeated those checks before the next class.

## A closer look
A repeatable reset needs a negative test too. For example, a student account should open the class share and be refused access to an instructor folder. A successful domain sign-in alone would miss a permissions problem.
