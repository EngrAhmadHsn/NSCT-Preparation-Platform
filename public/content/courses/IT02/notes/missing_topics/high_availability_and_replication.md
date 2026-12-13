# High Availability and Replication

**High availability (HA)** means keeping the database reachable and correct through component failures, with downtime measured in seconds or minutes rather than hours. **Replication** is the mechanism that makes this possible: changes made on a primary server are copied to one or more standbys, so a standby can take over if the primary fails. HA is not the same as backup — a backup restores data after loss or corruption, while replication keeps a second live copy for failover — and a complete design needs both ([PostgreSQL docs, High Availability, Load Balancing, and Replication](https://www.postgresql.org/docs/current/high-availability.html)).

## Mechanics

**Physical streaming replication** ships the write-ahead log (WAL) from the primary to a standby that continuously replays it. The standby is a block-for-block copy, so it is read-only and can serve read-only queries if hot standby is enabled. Replication can be:

- **Synchronous:** the primary waits until a standby confirms it has written the commit record. This gives zero data loss on failover but adds commit latency proportional to network round-trip time.
- **Asynchronous:** the primary does not wait. Commit latency is unaffected, but a crash can lose the most recent transactions that had not yet reached the standby.
- **Quorum-based:** the primary waits for any N of M standbys, trading one standby's latency for availability.

**Logical replication** decodes row-level changes and applies them to a subscriber. It can replicate selected tables, work across major versions, and feed a different schema, but it does not replicate DDL or sequences automatically.

**Failover** has three parts: detecting that the primary is gone (health checks and fencing, not just a failed ping), promoting a standby (which must stop replaying and start accepting writes), and redirecting clients (DNS, virtual IP, or a proxy). **STONITH/fencing** — powering off or isolating the old primary — is essential; two nodes that both accept writes cause split brain and divergent data.

A **warm standby** is a standby that is already running and replaying WAL, so promotion only requires a trigger. It can also be used for read-only reporting, provided the application tolerates replication lag ([PostgreSQL docs, Log-Shipping Standby Servers](https://www.postgresql.org/docs/current/warm-standby.html)).

```text
primary --WAL stream--> standby 1 (sync, same DC)
        --WAL stream--> standby 2 (async, remote DR)
client --> proxy/VIP --> current primary
```

## Pitfalls

- **No fencing.** A network partition that leaves both nodes writable corrupts the data set; fencing must be designed and tested before failover is needed.
- **Monitoring only the primary.** Replication lag, standby replay state and WAL disk usage must be alerted on; a standby that has fallen behind cannot meet the recovery point objective.
- **Ignoring RPO/RTO.** Asynchronous replication may lose seconds of commits; if the business requires zero data loss, synchronous or quorum commit is mandatory.
- **Untested failover.** A failover procedure that has never been rehearsed fails in production, especially around client DNS caching and connection pools.
- **Assuming replication replaces backup.** A bad `DROP TABLE` replicates instantly. Point-in-time recovery from WAL archives and base backups is still required ([PostgreSQL docs, Backup and Restore](https://www.postgresql.org/docs/current/backup.html)).

## Sources

- PostgreSQL documentation, High Availability, Load Balancing, and Replication — https://www.postgresql.org/docs/current/high-availability.html
- PostgreSQL documentation, Log-Shipping Standby Servers — https://www.postgresql.org/docs/current/warm-standby.html
- PostgreSQL documentation, Backup and Restore — https://www.postgresql.org/docs/current/backup.html