# Engine Swap — All Cars

A browser-based engine-swap prototype for Need for Speed: Underground 2. Choose
an engine for a car, compare horsepower and torque, and restore the original
engine. Your selection is saved in the browser.

## Current content

The BMW M3 E46 is included with its original S54 engine and options for the
Nissan RB26DETT, Toyota 2JZ-GTE, Chevrolet LS1, and Mitsubishi 4G63T.

## Status

This is a prototype. It saves and displays engine selections but does not
change in-game performance; that requires a game adapter. Engine specifications
are reference values and have not been verified as in-game data.

## Run the browser demo

From this directory, start a local web server:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000` in a browser. The demo uses browser storage to
remember the selected engine. To open it on a phone on the same Wi-Fi network,
start the server with `python3 -m http.server 8000 --bind 0.0.0.0` and visit
`http://<computer-LAN-IP>:8000` on the phone.
