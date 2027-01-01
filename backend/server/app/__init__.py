import os
import time

# Slots, visits, doses and camps are all in India time, and the code compares
# them with the server's own clock. Hosts run on UTC, 5.5 hours behind, which
# kept times on sale after they had passed. Written as a rule, not a place name,
# so it needs no time zone files. Stored timestamps are UTC and do not change.
if hasattr(time, "tzset"):
    os.environ["TZ"] = "IST-5:30"
    time.tzset()
elif time.timezone != -19800 or time.daylight:
    raise RuntimeError("Set the system time zone to India Standard Time before starting the server.")
