# Ports and Sockets

## Definition and the problem it solves

An IP address identifies a host, not a program. A **port** is a 16-bit transport-layer identifier that names one endpoint of communication on that host, and a **socket** is the operating-system object that binds a protocol together with a local address/port pair and (once connected) a remote address/port pair. Without ports a host could run only one network application per protocol; with them, one IP address multiplexes thousands of concurrent conversations, and the receiver can demultiplex each arriving segment to the right process. Ports are defined independently of the OS, so the transport layer maps port numbers to OS process identifiers itself.

## Mechanics

UDP (RFC 768) and TCP (RFC 9293) both carry a 16-bit source port and a 16-bit destination port, so each protocol has at most 65,536 port numbers (0–65535; port 0 is reserved and means "let the OS choose"). RFC 6335 divides the space into three ranges:

- 0–1023 — system / well-known ports, assigned by IANA, requiring privileged binding on most systems (HTTP 80, SSH 22, DNS 53).
- 1024–49151 — user / registered ports, also IANA-registered but bindable by ordinary processes.
- 49152–65535 — dynamic / private ports, used for ephemeral client ports and never registered.

Demultiplexing differs by protocol. UDP delivers a datagram using the destination IP and destination port (a 2-tuple) and returns the source pair to the application; TCP identifies a connection by the full 5-tuple — protocol, source IP, source port, destination IP, destination port — which is why a server can hold many simultaneous connections on one listening port (RFC 9293). RFC 1122 requires hosts to support these semantics and to handle unknown ports gracefully.

Socket API lifecycle. Server: `socket()` creates the endpoint, `bind()` attaches a local IP/port, `listen()` marks it passive with a backlog, and `accept()` returns a *new* connected socket per client while the listening socket stays open. Client: `socket()` then `connect()`, which triggers the TCP handshake and implicitly binds an ephemeral source port. Data moves with `send()`/`recv()`; `close()` releases the descriptor. Invariants: a listening socket never carries payload; `bind()` on an already-bound local port fails (`EADDRINUSE`) unless address reuse is enabled; `accept()` is idempotent per completed connection, so the listening socket must stay alive.

## Minimal example

```python
import socket
s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)   # protocol = TCP
s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
s.bind(("0.0.0.0", 8080))      # local IP + local port
s.listen(5)                     # backlog of pending connections
conn, (rip, rport) = s.accept() # new socket; 5-tuple now (TCP, local, 8080, rip, rport)
conn.sendall(b"hello")
conn.close(); s.close()
```

A client reaching this server from `10.0.0.7:51934` produces the tuple `(TCP, 10.0.0.7, 51934, 203.0.113.5, 8080)`, which is unique even if 10,000 clients hit port 8080 at once.

## Common pitfalls

- Binding to `0.0.0.0` exposes the service on every interface; binding to `127.0.0.1` makes it unreachable from off-host. The choice is a security decision, not a convenience.
- Port numbers are per protocol: UDP/53 and TCP/53 are different endpoints, so a firewall rule opening only TCP/53 silently breaks DNS.
- Ephemeral ports are a finite resource (about 16,000 per destination); connection churn can exhaust them long before CPU or bandwidth saturates.
- Confusing the listening socket with the connected socket leads to code that closes the server after one client or writes data on a socket that never completes a handshake.
- Treating a port as proof of an application is unsound — any process with bind rights can impersonate a well-known port.

## Sources

- RFC 9293 — Transmission Control Protocol (TCP): https://www.rfc-editor.org/rfc/rfc9293.html
- RFC 6335 — Internet Assigned Numbers Authority (IANA) Procedures for the Management of the Service Name and Transport Protocol Port Number Registry: https://www.rfc-editor.org/rfc/rfc6335.html
- RFC 768 — User Datagram Protocol: https://www.rfc-editor.org/rfc/rfc768.html
- RFC 1122 — Requirements for Internet Hosts — Communication Layers: https://www.rfc-editor.org/rfc/rfc1122.html
