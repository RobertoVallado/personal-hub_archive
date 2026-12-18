## Key Terms Glossary

A curated collection of important terms and definitions maintained as a personal reference, with clean explanations and supporting references.
>Entries may appear in both French and English.


---

### Authentication

**Definition**  
The process of verifying the identity of a user, system, or application.

**Context / Usage**  
Commonly used in web applications to control access to protected resources.

**References**

* [Wikipedia: Authentication / computer Science ](https://en.wikipedia.org/wiki/Authentication#In_computer_science)

---

### Role-Based Access Control (RBAC)

**Definition** A method of restricting network or application access based on the roles of individual users within an enterprise. In this model, permissions are assigned to specific roles (e.g., Admin, Editor, Viewer) rather than to individual users.

**Context / Usage** 
Used in corporate environments and SaaS applications to simplify permission management; when a user's job function changes, you simply change their role rather than updating dozens of individual permissions.

**References**

* [Wikipedia: Role-based access control](https://en.wikipedia.org/wiki/Role-based_access_control)

---

### Whitelist (Allowlist)

**Definition** 
A cybersecurity strategy that grants access or privileges only to a specific list of approved entities (IP addresses, applications, or email addresses), while blocking everything else by default.

**Context / Usage** 
Often used in firewall configurations or email filters to ensure that only "known-good" traffic can interact with a sensitive system. This is the opposite of a "Blacklist."

**References**

* [Wikipedia: Whitelisting](https://en.wikipedia.org/wiki/Whitelisting)

---

### Context-Based Authorization

**Definition** A dynamic access control method that evaluates the circumstances of a requests...such as the users location, the time of day, the device being used, and the security posture of the network, before granting access.

**Context / Usage** Crucial for **Zero Trust** architectures, where an authenticated user might be allowed to view data from a corporate laptop at the office but denied access if trying to login from a public IP address in a different country.

**References**

* [Wikipedia: Attribute-based access control](https://en.wikipedia.org/wiki/Attribute-based_access_control)

---

### Domain-Driven Design (DDD)

**Definition** A software development approach that focuses on matching the software implementation to a complex business domain. It emphasizes a "Ubiquitous Language" shared between developers and domain experts to ensure the code accurately reflects business logic.

**Context / Usage** Commonly applied in microservices architecture to define "Bounded Contexts," ensuring that different parts of a large system have clear boundaries and specific responsibilities.

**References**

* [Wikipedia: Domain-driven design](https://en.wikipedia.org/wiki/Domain-driven_design)

---

### Cross-Site Scripting (XSS)

**Definition** A security vulnerability where an attacker injects malicious scripts into content delivered to other users from a trusted website. This occurs when an application includes untrusted data in a web page without proper validation or escaping.

**Context / Usage** Used by attackers to steal session cookies or hijack user accounts. Preventing XSS is a primary focus of web developers using frameworks like React or Angular, which provide built-in protection against many XSS vectors.

**References**

* [Wikipedia: Cross-site scripting](https://en.wikipedia.org/wiki/Cross-site_scripting)

---

### Epitomize

**Definition** To serve as a perfect or typical example of a particular quality or type; to be the "core" of something.

**Context / Usage** Used in professional and academic writing to describe a person, project, or concept that embodies the highest standards of its category (e.g., "The new security protocols **epitomize** the company's commitment to user privacy").

**References**

* [Wikipedia: Paradigm](https://en.wikipedia.org/wiki/Paradigm)

---

### Data Transfer Objects (DTOs)

**Definition** An object that carries data between processes in order to reduce the number of method calls. DTOs are simple containers for data (usually just getters and setters) and do not contain any business logic.

**Context / Usage** Frequently used in REST APIs to transform internal database entities into a specific format that the client (frontend) needs, effectively decoupling the internal data model from the external API.

**References**

* [Wikipedia: Data transfer object](https://en.wikipedia.org/wiki/Data_transfer_object)

---

### Infrastructure as Code (IaC)

**Definition**
The practice of managing and provisioning computing infrastructure through machine-readable configuration files rather than through manual processes or interactive configuration tools.

**Context / Usage**
Used with tools like Terraform, Ansible, and AWS CloudFormation to version-control infrastructure alongside application code, reproduce environments consistently, and automate deployments. The Terraform lab (DY67) is a direct example: the entire Azure environment is defined in `.tf` files and can be created or destroyed with a single command.

**References**

* [Wikipedia: Infrastructure as code](https://en.wikipedia.org/wiki/Infrastructure_as_code)

---

### Dependency Injection (DI)

**Definition**
A design pattern in which an object receives its dependencies from an external source rather than creating them itself. The dependencies are "injected" into the object, typically through constructor parameters.

**Context / Usage**
Core to modern frameworks like ASP.NET Core and Spring. Enables loose coupling between components, simplifies unit testing (inject a mock instead of the real service), and supports the Dependency Inversion principle of SOLID. In ASP.NET Core, services are registered in the DI container with a lifetime (Transient, Scoped, Singleton) and injected automatically.

**References**

* [Wikipedia: Dependency injection](https://en.wikipedia.org/wiki/Dependency_injection)

---

### ORM (Object-Relational Mapper)

**Definition**
A technique that converts data between a relational database and an object-oriented programming language, letting developers work with database records as native objects without writing raw SQL.

**Context / Usage**
Used with tools like Entity Framework Core (C#), Hibernate (Java), and SQLAlchemy (Python). The ORM generates SQL from LINQ queries, manages change tracking, and handles migrations. The trade-off is that complex or performance-critical queries sometimes require dropping back to raw SQL.

**References**

* [Wikipedia: Object-relational mapping](https://en.wikipedia.org/wiki/Object%E2%80%93relational_mapping)

---

### JWT (JSON Web Token)

**Definition**
A compact, URL-safe token format used to represent claims between two parties. A JWT encodes a JSON payload and is digitally signed so the receiver can verify its authenticity without contacting an authentication server.

**Context / Usage**
Widely used for stateless authentication in REST APIs and single-page applications. The server issues a JWT on login; subsequent requests include it in the `Authorization: Bearer` header. Because JWTs are self-contained, they cannot be revoked before expiry without a server-side blocklist; a key trade-off to know.
<!-- so 90's ̿' ̿'\̵͇̿̿\з=(◕_◕)=ε/̵͇̿̿/'̿'̿ ̿ -->

**References**

* [Wikipedia: JSON Web Token](https://en.wikipedia.org/wiki/JSON_Web_Token)

---

### CORS (Cross-Origin Resource Sharing)

**Definition**
A browser security mechanism that controls whether a web page may request resources from a different domain than the one that served it. Servers opt in by including specific HTTP response headers.

**Context / Usage**
Relevant whenever a frontend on one domain (e.g., `app.example.com`) calls an API on another (e.g., `api.example.com`). CORS is enforced by the browser, not the server; Direct API calls via curl or Postman are never blocked. Misconfigured CORS (e.g., `AllowAnyOrigin` combined with `AllowCredentials`) is a common security mistake.

**References**

* [Wikipedia: Cross-origin resource sharing](https://en.wikipedia.org/wiki/Cross-origin_resource_sharing)

---

### OAuth 2.0

**Definition**
An open authorization framework that allows an application to obtain limited access to a user's account on a third-party service without the user sharing their credentials. The user grants consent; the service issues an access token.

**Context / Usage**
Widely used for "Sign in with Google / GitHub" flows and delegated API access. OAuth 2.0 handles authorization (what can the app access?). OpenID Connect (OIDC) is the identity layer built on top that adds authentication (who is the user?). In ASP.NET Core, `AddAuthentication().AddGoogle(...)` wires up OIDC under the hood.

**References**

* [Wikipedia: OAuth](https://en.wikipedia.org/wiki/OAuth)

---

### Middleware

**Definition**
Software that sits between two layers of a system, processing requests and responses as they pass through. In web frameworks, middleware is a pipeline of components where each handles a specific cross-cutting concern.

**Context / Usage**
In ASP.NET Core, middleware components handle authentication, logging, CORS, exception handling, and routing. Each component decides whether to pass the request to the next one in the chain. Order matters: registering `UseAuthorization` before `UseAuthentication` breaks token validation.

**References**

* [Wikipedia: Middleware](https://en.wikipedia.org/wiki/Middleware)

---

### Repository Pattern

**Definition**
A design pattern that abstracts the data access layer behind an interface, presenting a collection-like API for querying and persisting domain objects without exposing database details to the rest of the application.

**Context / Usage**
Common in enterprise applications to decouple business logic from the data access technology (Entity Framework, Dapper, etc.). Makes unit testing easier by allowing the repository to be replaced with an in-memory fake. The counter-argument: `DbContext` in Entity Framework Core already implements the repository and unit-of-work patterns, so adding another layer can be redundant overhead.

**References**

* [Wikipedia: Domain-driven design](https://en.wikipedia.org/wiki/Domain-driven_design)

---

### Garbage Collection (GC)

**Definition**
An automatic memory management technique in which the runtime periodically identifies and reclaims heap memory occupied by objects that are no longer reachable, freeing developers from manually deallocating memory.

**Context / Usage**
Used in .NET, Java, Go, and other managed runtimes. .NET's GC uses a generational model (Gen 0, Gen 1, Gen 2) based on the observation that most objects die young, collecting short-lived objects frequently and long-lived ones rarely. Important caveat: the GC only manages *managed* memory. Unmanaged resources (file handles, database connections, sockets) must be released explicitly via `IDisposable` and the `using` pattern.

**References**

* [Wikipedia: Garbage collection (computer science)](https://en.wikipedia.org/wiki/Garbage_collection_(computer_science))

---

### Optimistic Concurrency

**Definition**
A concurrency control strategy that allows multiple transactions to proceed simultaneously without locking shared resources, but checks for conflicts at commit time. If a conflict is detected, the operation is rejected and the caller must retry.

**Context / Usage**
Commonly used in databases and ORMs. In Entity Framework Core, a row version or timestamp column is used to detect whether another user modified the same record between read and write. Assumes conflicts are rare, making it more efficient than pessimistic locking (which holds a lock for the duration of the transaction) for read-heavy workloads.

**References**

* [Wikipedia: Optimistic concurrency control](https://en.wikipedia.org/wiki/Optimistic_concurrency_control)

---

### VLAN (Virtual LAN)

**Definition**
A logical broadcast domain carved out of a physical switch, or a group of switches. Ports in different VLANs cannot talk at Layer 2, even on the same switch; traffic between them must be routed.

**Context / Usage**
Used to separate users, voice, servers and management without separate hardware. A port carries one VLAN as an *access* port, or many as a *trunk*. Practised in the Cert Prep [VLANs and trunks lab](cert-prep/labs/vlans-trunks.md).

**References**

* [Wikipedia: VLAN](https://en.wikipedia.org/wiki/VLAN)

---

### IEEE 802.1Q (Trunking)

**Definition**
The standard for carrying several VLANs over one link by inserting a 4-byte tag with a 12-bit VLAN ID into each Ethernet frame. Frames in the *native* VLAN cross the trunk untagged.

**Context / Usage**
Configured on switch-to-switch and switch-to-router links. A native VLAN mismatch between the two ends quietly leaks traffic between VLANs and is a classic troubleshooting case.

**References**

* [Wikipedia: IEEE 802.1Q](https://en.wikipedia.org/wiki/IEEE_802.1Q)

---

### Spanning Tree Protocol (STP)

**Definition**
A Layer 2 protocol that prevents switching loops by electing a root bridge and putting redundant ports into a blocking state, keeping one loop-free path between any two switches.

**Context / Usage**
On by default on switches. Rapid STP (802.1w) converges in seconds instead of 30–50 seconds. The root election and port roles are drawn out in the Cert Prep [diagrams](cert-prep/reference/diagrams.md#stp-root-bridge-and-port-roles).

**References**

* [Wikipedia: Spanning Tree Protocol](https://en.wikipedia.org/wiki/Spanning_Tree_Protocol)

---

### EtherChannel (Link Aggregation)

**Definition**
Bundling several physical links between two devices into one logical link, so that STP sees a single port and traffic is load-shared across the members.

**Context / Usage**
Negotiated with LACP (the open standard, 802.3ad/802.1AX) or Cisco's PAgP, or forced on statically. All member ports must match in speed, duplex and VLAN settings.

**References**

* [Wikipedia: Link aggregation](https://en.wikipedia.org/wiki/Link_aggregation)

---

### Subnet

**Definition**
A range of IP addresses that share the same network prefix, defined by a prefix length or mask. Devices in the same subnet reach each other directly; anything else goes through a router.

**Context / Usage**
Every interface address implies a network address (all host bits 0) and a broadcast address (all host bits 1). A /24 holds 254 usable hosts; a /30 holds 2. Drilled in the Cert Prep [subnetting trainer](cert-prep/practice/subnetting.md).

**References**

* [Wikipedia: Subnet](https://en.wikipedia.org/wiki/Subnet)

---

### CIDR (Classless Inter-Domain Routing)

**Definition**
Addressing in which the network/host boundary can sit at any bit, written as a prefix length such as `/26`, replacing the fixed class A/B/C boundaries.

**Context / Usage**
Makes variable-length subnetting (VLSM) and route summarisation possible. The prefix lengths, masks and block sizes are tabulated in the Cert Prep [subnetting reference](cert-prep/reference/subnetting.md).

**References**

* [Wikipedia: Classless Inter-Domain Routing](https://en.wikipedia.org/wiki/Classless_Inter-Domain_Routing)

---

### Longest Prefix Match

**Definition**
The rule a router uses to choose between routing table entries that all contain the destination: the most specific route (the longest prefix) wins, regardless of administrative distance or metric.

**Context / Usage**
A packet to 10.1.1.5 matching both 10.0.0.0/8 and 10.1.1.0/24 follows the /24. The default route 0.0.0.0/0 matches everything and is used only when nothing more specific does.

**References**

* [Wikipedia: Longest prefix match](https://en.wikipedia.org/wiki/Longest_prefix_match)

---

### Administrative Distance (AD)

**Definition**
A trust value from 0 to 255 that a router uses to choose between routes to the *same* prefix learned from different sources. Lower is preferred.

**Context / Usage**
Connected 0, static 1, eBGP 20, EIGRP 90, OSPF 110, RIP 120. A floating static route sets a higher AD on purpose so it only appears when the dynamic route disappears.

**References**

* [Wikipedia: Administrative distance](https://en.wikipedia.org/wiki/Administrative_distance)

---

### OSPF (Open Shortest Path First)

**Definition**
A link-state interior routing protocol. Routers flood link-state advertisements within an area, build an identical map of the network, and each runs Dijkstra's algorithm to compute the shortest paths by cost.

**Context / Usage**
The routing protocol the exam focuses on. Neighbours must agree on area, subnet, timers and authentication. On Ethernet segments a DR and BDR are elected to reduce flooding; see the Cert Prep [DR/BDR diagram](cert-prep/reference/diagrams.md#ospf-drbdr-election).

**References**

* [Wikipedia: Open Shortest Path First](https://en.wikipedia.org/wiki/Open_Shortest_Path_First)

---

### First Hop Redundancy Protocol (FHRP)

**Definition**
A family of protocols (HSRP, VRRP, GLBP) that let two or more routers share a virtual IP and MAC address, so hosts keep their default gateway if one router fails.

**Context / Usage**
Hosts are configured with the virtual address. One router is active and answers for it; a standby takes over within seconds. Priority and pre-emption decide which router is active.

**References**

* [Wikipedia: First-hop redundancy protocol](https://en.wikipedia.org/wiki/First-hop_redundancy_protocol)

---

### ARP (Address Resolution Protocol)

**Definition**
The protocol that finds the MAC address belonging to an IPv4 address on the local segment: a broadcast request, answered by a unicast reply.

**Context / Usage**
Runs before the first frame to any local host or the default gateway. Spoofed replies are the basis of man-in-the-middle attacks, which Dynamic ARP Inspection blocks. IPv6 uses Neighbor Discovery instead.

**References**

* [Wikipedia: Address Resolution Protocol](https://en.wikipedia.org/wiki/Address_Resolution_Protocol)

---

### DHCP (Dynamic Host Configuration Protocol)

**Definition**
A protocol that leases an IP address, mask, default gateway and DNS servers to a client, using the four-message Discover, Offer, Request, Acknowledge exchange.

**Context / Usage**
The client's first messages are broadcasts, so a router between client and server needs `ip helper-address` to relay them. DHCP snooping stops rogue servers handing out bad gateways.

**References**

* [Wikipedia: Dynamic Host Configuration Protocol](https://en.wikipedia.org/wiki/Dynamic_Host_Configuration_Protocol)

---

### NAT (Network Address Translation)

**Definition**
Rewriting IP addresses (and, with PAT, ports) in packets as they cross a router, typically to let private RFC 1918 addresses reach the internet through a public one.

**Context / Usage**
Static NAT maps one inside address to one outside address; dynamic NAT uses a pool; PAT (NAT overload) shares a single address among many hosts by tracking ports. Inside local, inside global, outside local and outside global name the four address views.

**References**

* [Wikipedia: Network address translation](https://en.wikipedia.org/wiki/Network_address_translation)

---

### Access Control List (ACL)

**Definition**
An ordered list of permit and deny entries that a router checks top to bottom against a packet, stopping at the first match. An implicit "deny everything" ends every list.

**Context / Usage**
Standard ACLs match only the source address and are placed close to the destination; extended ACLs match protocol, source, destination and ports and are placed close to the source. Addresses are matched with wildcard masks.

**References**

* [Wikipedia: Access-control list](https://en.wikipedia.org/wiki/Access-control_list)

---

### DHCP Snooping

**Definition**
A switch security feature that classifies ports as trusted or untrusted and drops DHCP server messages arriving on untrusted ports, while building a table of which IP was leased to which MAC on which port.

**Context / Usage**
Stops rogue DHCP servers. The binding table it builds is reused by Dynamic ARP Inspection and IP Source Guard. Uplinks towards the legitimate server are set as trusted.

**References**

* [Wikipedia: DHCP snooping](https://en.wikipedia.org/wiki/DHCP_snooping)

---

### Wi-Fi Protected Access (WPA2 / WPA3)

**Definition**
The security certifications for wireless LANs. WPA2 uses AES-CCMP encryption; WPA3 adds SAE, which resists offline password guessing, and requires protected management frames.

**Context / Usage**
Both come in *Personal* mode (a pre-shared key) and *Enterprise* mode (802.1X with a RADIUS server). Configured per WLAN on a wireless LAN controller; see the Cert Prep [wireless lab](cert-prep/labs/wireless.md).

**References**

* [Wikipedia: Wi-Fi Protected Access](https://en.wikipedia.org/wiki/Wi-Fi_Protected_Access)

---

### IPv6 Address

**Definition**
A 128-bit address written as eight groups of four hex digits. Leading zeros in a group may be dropped, and one run of all-zero groups may be replaced by `::`.

**Context / Usage**
Global unicast (2000::/3), unique local (FC00::/7), link-local (FE80::/10) and multicast (FF00::/8) are the types to recognise. Hosts can configure themselves with SLAAC, and EUI-64 builds an interface ID from the MAC address.

**References**

* [Wikipedia: IPv6 address](https://en.wikipedia.org/wiki/IPv6_address)

---

### Syslog

**Definition**
A standard for sending event messages from devices to a central collector, each tagged with a facility and a severity from 0 (emergency) to 7 (debug).

**Context / Usage**
Setting a logging level sends that severity and everything more severe. Accurate timestamps depend on NTP, otherwise logs from different devices cannot be correlated.

**References**

* [Wikipedia: Syslog](https://en.wikipedia.org/wiki/Syslog)

---

### SNMP (Simple Network Management Protocol)

**Definition**
A protocol for monitoring and managing devices: a manager polls agents for values in a MIB (Get), changes them (Set), and agents push alerts unprompted (Trap, Inform).

**Context / Usage**
SNMPv2c authenticates with a plain-text community string; SNMPv3 adds real authentication and encryption and is the version to deploy. Agents listen on UDP 161, managers receive traps on UDP 162.

**References**

* [Wikipedia: Simple Network Management Protocol](https://en.wikipedia.org/wiki/Simple_Network_Management_Protocol)

---

### Software-Defined Networking (SDN)

**Definition**
An architecture that separates the control plane (deciding where traffic goes) from the data plane (forwarding it), moving the decisions into a central controller that programs the devices.

**Context / Usage**
Applications talk to the controller through a northbound API (typically REST); the controller talks to devices through southbound interfaces such as NETCONF or OpenFlow. Underpins controller-based campus and data-centre fabrics.

**References**

* [Wikipedia: Software-defined networking](https://en.wikipedia.org/wiki/Software-defined_networking)

---

### Retrieval-Augmented Generation (RAG)

**Definition**
A technique in which relevant documents are retrieved from a knowledge source and added to a language model's prompt, so its answer is grounded in that material rather than in its training data alone.

**Context / Usage**
Relevant to the AI topics added in exam v2.0: an assistant that answers from a network's own documentation and configs is a RAG system. Retrieval quality limits answer quality, and generated answers still need checking.

**References**

* [Wikipedia: Retrieval-augmented generation](https://en.wikipedia.org/wiki/Retrieval-augmented_generation)

---
