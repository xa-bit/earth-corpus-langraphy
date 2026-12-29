# `kill -9 $(lsof -ti :3000)` hangs — external volume I/O wait

## Symptom

Closing the Web server with the usual `kill -9 $(lsof -ti :3000)` appears to hang for minutes. In fact `kill` is never reached: the **command substitution `lsof -ti :3000` itself blocks**.

## What we observed (2026-12-29 07:40–07:45 CET)

- `lsof -nP -iTCP:3000` and `lsof -ti :3000` sat in **`U` (uninterruptible kernel wait)**; `df -h` and `ls -ld "/Volumes/Elements SE"` also blocked in `U`.
- `stat` on `/`, `/Users/xsc`, `/Users/xsc/d`, `/Volumes/OpenCode`, `/Volumes/Bionic 1.2.9+2-arm64` returned in **0.000 s**. Only `/Volumes/Elements SE` blocked.
- `/Volumes/Elements SE` is an exFAT external volume (`/dev/disk5s2`, mounted by fskit). Numerous CMIP7 downloader processes (`curl` / Python under `/Volumes/Elements SE/cmip/CMIP7/...`) were writing to it; several were in `U` state for tens of minutes.
- Port 3000 was already closed and no `node src/start.js` process was running. `lsof` was hanging while scanning processes/open files because the kernel was stuck on the external volume — **not because of port 3000 or the Web server**.
- A process in `U` state cannot be interrupted by `SIGKILL` until the kernel I/O wait returns; killing `lsof` will not make it exit immediately.

Conclusion: the slow "close port" is an **external-drive I/O hang**, not an app bug and not a port-release problem. `lsof` scans all processes/files, so it inherits the hang; `kill -9 $(...)` waits forever for `lsof` output.

## Safe server stop/restart (no lsof)

Use the built-in scripts — they use `pgrep`/a TCP connect and never enumerate mounts:

```bash
npm run stop       # SIGTERM → SIGKILL if needed; verifies port 3000 is free
npm run restart    # npm run stop && npm start
npm run stop -- --port 3000
```

Manual equivalents for the local server:

```bash
pkill -f 'node src/start.js'        # no lsof; only matches the server
# or inspect first:
pgrep -fl 'node src/start.js'
```

Do **not** use `pkill -f node` (too broad) and avoid `lsof -ti :3000` while any volume is unresponsive.

## Recovering the hung external volume

1. Check `/Volumes/Elements SE` and the USB power/cable first.
2. Identify the stuck writers (read-only check):

   ```bash
   ps -axo pid,ppid,stat,etime,command | grep '/Volumes/Elements SE' | grep -v grep
   ```

   The CMIP7 downloader processes write there; stop them if the user agrees they can be interrupted.
3. Try Finder → Eject, or `diskutil unmount force "/Volumes/Elements SE"` (force-unmount may discard in-flight writes; only when the user accepts that).
4. If the volume still cannot be unmounted because a process is stuck in `U`, reboot macOS (or physically disconnect the drive only after the system is shut down). After reboot run Disk Utility First Aid on the exFAT volume before resuming large downloads.
5. Until the volume is recovered, avoid `df`, `lsof`, `du`, or `find` across `/Volumes`; they can each block for minutes.

## Diagnostic tip

If a command seems hung, inspect its state without lsof/df:

```bash
ps -axo pid,ppid,stat,etime,command | awk '$3 ~ /^U/ {print}' | head -20
```

`U` = uninterruptible wait on kernel I/O; `S+`/`R+` = normally interruptible. Our diagnostic `lsof`/`df`/`ls` processes were killed; user data/CMIP downloader processes were left untouched.
