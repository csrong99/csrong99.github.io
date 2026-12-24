---
title: One buffer is not enough
description: >-
  The Surface Pro 7 camera worked once on Linux, then claimed to be in use. The
  fix was to make the driver wait for three buffers.
date: 2026-12-25
published: true
tags:
  - linux
  - kernel
  - v4l2
---
The Surface Pro 7’s cameras hang off an Intel image processor that has no driver in mainline Linux. A [community driver](https://github.com/paicheck/surfacepro7-camera-ir) gets most of the way there. With it, the camera would open once, and after that apps were told it was in use.

This is about one of the [patches](https://github.com/csrong99/sp7-pro-ipu4-camera) that fixed that, a short one that explains a lot. The patches were written with help from Claude Code.

## Count the buffers

A camera driver does not own the memory that frames land in. The application queues empty buffers, the hardware fills them, and the application takes them back. So one thing to vary is how many buffers are waiting when the stream starts:

| Buffers queued at start | Successful starts |
| --- | --- |
| 1 | 0 of 4 |
| 2 | 2 of 4 |
| 4 | 20 of 20 |

These are small samples, but the direction is hard to miss.

## Where the only buffer goes

Applications on a modern desktop reach the camera through PipeWire and libcamera. libcamera asks the driver to start streaming first, and queues its buffers afterwards. The driver was happy to begin as soon as the first one arrived, and then four things happened in a row:

1. The sensor powered up. Its first frame is often corrupt.
2. That bad frame used up the only buffer.
3. The driver was still inside the call that queued the first buffer, checking that the stream had started. That blocked libcamera from queuing a second.
4. With nowhere to put new data, the receiver’s queue overflowed. Restarting the sensor alone did not bring it back.

The application was waiting for a frame, and the driver was waiting for a buffer that could not arrive.

## The fix is one field

The kernel’s video buffer framework already has a setting for this. A driver can state how many buffers it needs before its start function is called:

```c
#define IPU_ISYS_MIN_QUEUED_BUFFERS	3

aq->vbq.min_queued_buffers = IPU_ISYS_MIN_QUEUED_BUFFERS;
```

libcamera’s simple pipeline queues at least three buffers, so three is always reached. A corrupt first frame can now waste one buffer and still leave two for good frames.

The rest of the patch deals with a side effect. The framework now hands over the waiting buffers just before the driver has set up its pipeline, so the function that receives them must check for that and leave them on a list.

## Much rarer is not never

A start can still stall on a bad first frame. In one test run the front camera did so in 2 of 7 starts, and in later runs not at all. The cause is unknown. A later patch handles it by restarting the whole stream after about 1.5 seconds, so the picture should arrive a little late instead of never. That path has passed with simulated stalls. No real one has happened since, so it has not yet been proved on one.

All of this has been tested on a single Surface Pro 7. If you have another, the repository includes the test scripts.
