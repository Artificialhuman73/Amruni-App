import os
import time

# Slots, visits, doses and camps are all in India time, and the code compares
# them with the server's own clock. Hosts run on UTC, 5.5 hours behind, which
# kept times on sale after they had passed. Written as a rule, not a place name,
# so it needs no time zone files. Stored timestamps are UTC and do not change.
os.environ["TZ"] = "IST-5:30"
time.tzset()
