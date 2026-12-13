# OpenStack: an open-source IaaS control plane

## Core idea and the problem it solves

OpenStack is a collection of cooperating projects that turn a pool of commodity Linux servers into an **Infrastructure-as-a-Service** cloud — the open-source counterpart of Amazon EC2/S3 that an operator can run on their own hardware ([OpenStack.org](https://www.openstack.org/)). It solves the *same* problem AWS solved: decoupling the consumer of compute/storage/network from the physical machines, so that a tenant can self-provision a VM, attach a volume, and wire a network through an API instead of a ticket to the sysadmin. For a parallel-and-distributed-computing course it is the standard way to build a private cluster-as-a-service, and it is the reference point for the handout's AWS material.

## Mechanics

Every component is a set of daemons on Linux, exposes a REST API, and speaks to the others over the same message bus; the user interacts through the `openstack` CLI (recommended) or the per-project clients (still supported), and everything is multi-tenant via **Keystone**.

- **Keystone — identity.** Provides API client authentication, service discovery (the service catalogue a client uses to find the other endpoints), and distributed multi-tenant authorisation ([Keystone docs](https://www.openstack.org/software/project-navigator/openstack-components)). Every other call is validated against it.
- **Nova — compute.** Provisions compute instances: virtual machines, bare-metal servers via **Ironic**, and limited system containers ([Nova docs](https://www.openstack.org/software/project-navigator/openstack-components)). Nova needs Glance for images, Neutron for the networks an instance attaches to on boot, and **Placement** to track the inventory of resources and pick the provider that will host the VM. Nova's API evolves by **microversions**, so a client can pin a version. Large deployments shard the compute environment into **cells** — a hard-to-change decision that must be planned up front.
- **Neutron — networking.** "Network connectivity as a service" between interface devices (vNICs) managed by other OpenStack services ([Neutron docs](https://www.openstack.org/software/project-navigator/openstack-components)), implemented as a service with pluggable agents (L2/L3, DHCP, metadata) and add-ons such as FWaaS.
- **Cinder — block storage.** Supplies attachable volumes to Nova instances ([Cinder docs](https://www.openstack.org/software/project-navigator/openstack-components)).
- **Swift — object storage.** A highly available, distributed, **eventually consistent** object/blob store ([Swift docs](https://www.openstack.org/software/project-navigator/openstack-components)). *Note:* this OpenStack Swift is unrelated to the Swift parallel scripting language also named in the NSCT outline.
- **Glance — image.** Discovery, registration and retrieval of the data assets (VM images, snapshots) other services consume; it also hosts a *metadefs* catalogue ([Glance docs](https://www.openstack.org/software/project-navigator/openstack-components)).
- **Heat — orchestration.** Template-based orchestration of composite cloud applications ([Heat docs](https://www.openstack.org/software/project-navigator/openstack-components)) — the declarative "launch my whole stack" layer.
- **Horizon — dashboard.** The canonical web UI over Nova, Swift, Keystone and friends ([Horizon docs](https://www.openstack.org/software/project-navigator/openstack-components)).

The control-plane invariants: tenant isolation is enforced at Keystone; no service trusts the client's resource numbers, it consults Placement/Glance/Neutron; and the API is versioned so an upgrade does not break running automation.

## Minimal example

```bash
# authenticated against keystone via clouds.yaml / env vars
openstack flavor list --all                 # available machine shapes
openstack image list                        # glance catalogue
openstack network create net-a
openstack subnet create --network net-a --subnet-range 10.0.0.0/24 sub-a
openstack volume create --size 200 vol-data # cinder
openstack server create --flavor m1.large --image ubuntu-24.04 \
        --nic net-id=net-a --key-name mykey node-01
openstack server add volume node-01 vol-data
openstack stack create -t cluster.yaml mystack   # heat
```

## Common pitfalls

- **Treating OpenStack as one product.** It is a *federation of projects*; a working Nova without Neutron/Glance/Placement does nothing, and the failure usually shows up at `server create`.
- **Skipping microversions.** An old script against a new Nova can silently get old semantics; pin the microversion.
- **Cells and drivers chosen late.** Driver feature support (libvirt/KVM vs others) is uneven and not equally tested, and cell topology is essentially permanent.
- **Swift is eventually consistent.** Read-after-write and list-after-write are not guaranteed across the ring; do not build a lock service on it.
- **Underestimating the control plane.** A cloud is a distributed system in itself: the API, message bus and database are the scalability bottleneck, not the hypervisors.

## Sources

- [OpenStack services overview (Keystone, Nova, Neutron, Cinder, Swift, Glance, Heat, Horizon)](https://www.openstack.org/software/project-navigator/openstack-components)
