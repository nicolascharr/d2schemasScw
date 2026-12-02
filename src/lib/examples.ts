export interface Example {
  id: string
  label: string
  code: string
}

const PALETTE_EXAMPLE: Example = {
    id: 'color-palette',
    label: 'Color palette (reference)',
    code: `# Every palette class, by family. Apply one with \`class: <name>\`,
# or combine several: \`class: [info-edge; dashed]\`.
#
#   <family>          tinted fill      a region, or a node set apart
#   <family>-strong   solid fill       emphasis
#   <family>-outline  tint + border    a zone set apart, label in the strong hue
#   <family>-edge     coloured line    a connection (stroke + label colour)
#   dashed            dashed stroke    combine with any of the above

grid-rows: 2
grid-columns: 4
grid-gap: 32

primary: primary {
  class: primary
  strong: primary-strong { class: primary-strong }
  outline: primary-outline { class: primary-outline }
  strong -> outline: primary-edge { class: primary-edge }
}

secondary: secondary {
  class: secondary
  strong: secondary-strong { class: secondary-strong }
  outline: secondary-outline { class: secondary-outline }
  strong -> outline: secondary-edge { class: secondary-edge }
}

neutral: neutral {
  class: neutral
  strong: neutral-strong { class: neutral-strong }
  outline: neutral-outline { class: neutral-outline }
  strong -> outline: neutral-edge { class: neutral-edge }
}

info: info {
  class: info
  strong: info-strong { class: info-strong }
  outline: info-outline { class: info-outline }
  strong -> outline: info-edge { class: info-edge }
}

success: success {
  class: success
  strong: success-strong { class: success-strong }
  outline: success-outline { class: success-outline }
  strong -> outline: success-edge { class: success-edge }
}

warning: warning {
  class: warning
  strong: warning-strong { class: warning-strong }
  outline: warning-outline { class: warning-outline }
  strong -> outline: warning-edge { class: warning-edge }
}

danger: danger {
  class: danger
  strong: danger-strong { class: danger-strong }
  outline: danger-outline { class: danger-outline }
  strong -> outline: danger-edge { class: danger-edge }
}

dashed: dashed {
  class: neutral-outline
  outline: primary-outline { class: [primary-outline; dashed] }
  info: info-outline { class: [info-outline; dashed] }
  outline -> info: info-edge { class: [info-edge; dashed] }
}
`,
  }

/**
 * Every other example, alphabetically — which interleaves the primary-only
 * diagrams with the ones that use the wider palette.
 */
const DIAGRAM_EXAMPLES: Example[] = [
  {
    id: 'hybrid-cloud',
    label: 'Hybrid cloud',
    code: `# Outlined zones (pink / blue) drawn inside one region, the outside
# world in neutral grey, and private-network links dashed.
web: Public Web { class: neutral }

hybrid: Hybrid Cloud {
  vpc: VPC Private Networks { icon: scw:vpc }

  public: Public Cloud {
    class: secondary-outline
    gw: Public Gateway { icon: scw:public-gateway }
    lb: Load Balancers { icon: scw:lb }
    i1: Instance 1 { icon: scw:instance }
    i2: Instance 2 { icon: scw:instance }
  }

  private: Private Cloud {
    class: info-outline
    em1: Elastic Metal 1 { icon: scw:elastic-metal }
    em2: Elastic Metal 2 {
      icon: scw:elastic-metal
      vm1: VM 1 { class: primary }
      vm2: VM 2 { class: primary }
    }
  }
}

web <-> hybrid.public.gw { class: neutral-edge }
web <-> hybrid.public.lb { class: neutral-edge }
hybrid.public.lb <-> hybrid.public.i1
hybrid.public.lb <-> hybrid.public.i2

hybrid.public.gw -- hybrid.vpc { class: [primary-edge; dashed] }
hybrid.public.lb -- hybrid.vpc { class: [primary-edge; dashed] }
hybrid.public.i1 -- hybrid.vpc { class: [primary-edge; dashed] }
hybrid.public.i2 -- hybrid.vpc { class: [primary-edge; dashed] }
hybrid.private.em1 -- hybrid.vpc { class: [info-edge; dashed] }
hybrid.private.em2 -- hybrid.vpc { class: [info-edge; dashed] }
`,
  },
  {
    id: 'kapsule-shared-responsibility',
    label: 'Kapsule: managed vs. your data',
    code: `# Pink = included in the managed service, blue = your data.
# Node pools are dashed outlines: they scale, they aren't machines.
cp: Kubernetes Kapsule Control Plane {
  icon: scw:kubernetes
  class: secondary
}

pool: Node Pool (auto-scalable & auto-healing) {
  class: [primary-outline; dashed]

  w1: Worker node {
    icon: scw:instance
    class: primary-outline
    pod1: Pod { class: info }
    pod2: Pod { class: info }
    sys: System Applications { class: secondary }
  }

  w2: Worker node {
    icon: scw:instance
    class: primary-outline
    pod1: Pod { class: info }
    pod2: Pod { class: info }
    sys: System Applications { class: secondary }
  }
}

gpupool: GPU Node Pool {
  class: [primary-outline; dashed]

  gpu: GPU worker node {
    icon: scw:instance-gpu
    class: primary-outline
    pod1: Pod { class: info }
    pod2: Pod { class: info }
    sys: System Applications { class: secondary }
  }
}

vol1: Block Storage Volume { icon: scw:block-storage; class: info }
vol2: Block Storage Volume { icon: scw:block-storage; class: info }
lb: Load Balancer { icon: scw:lb }
registry: Container Registry { icon: scw:registry; class: info }

legend: Legend {
  class: neutral-outline
  managed: Included in managed services { class: secondary }
  data: Your data { class: info }
}

cp <-> pool.w1
cp <-> pool.w2
cp <-> gpupool.gpu
pool.w1 <-> vol1
pool.w2 <-> vol2
lb -> pool.w1: Unlimited & free traffic
lb -> pool.w2
registry -> gpupool.gpu: Pull & deploy { class: info-edge }
`,
  },
  {
    id: 'serverless-decision-tree',
    label: 'Which Serverless product?',
    code: `# A decision tree: green edges answer "yes", red edges answer "no".
direction: down

q1: Is your application a task or a web service?
q2: Is it based on micro services?
q3: Will your task last more than 15 minutes?
q4: Can these micro services be split into small functions?
q5: Do you need to scale it automatically?
q6: Does your task fit one of the Serverless Functions runtimes?

products: Recommended product {
  containers: Serverless Containers { icon: scw:containers }
  functions: Serverless Functions { icon: scw:functions }
  jobs: Serverless Jobs { icon: scw:serverless-jobs }
}

q1 -> q2: Web
q1 -> q3: Task

q2 -> q4: Yes { class: success-edge }
q2 -> products.containers: No { class: danger-edge }

q4 -> products.functions: Yes { class: success-edge }
q4 -> products.containers: No { class: danger-edge }

q3 -> products.jobs: Yes { class: success-edge }
q3 -> q5: No { class: danger-edge }

q5 -> q6: Yes { class: success-edge }
q5 -> products.jobs: No { class: danger-edge }

q6 -> products.functions: Yes { class: success-edge }
`,
  },
  {
    id: 'api-routes',
    label: 'API routes & events',
    code: `# Edges coloured by kind of traffic: pink = public API routes,
# blue = internal events, purple (default) = everything else.
# External actors are neutral grey.
direction: right

user: User { icon: scw:user; class: neutral }
mail: Mail or Webhook { icon: scw:transactional-email; class: neutral }
gw: API Gateway { icon: scw:api-gateway }

app: App {
  icon: scw:postgresql-mysql
  server: Server App { icon: scw:server }
  nats: NATS JetStream { icon: scw:nats }
  worker: Worker { icon: scw:server }
}

data: Data {
  icon: scw:postgresql-mysql
  server: Server Data { icon: scw:server }
  s3: Object Storage { icon: scw:object-storage }
}

auth: Auth {
  icon: scw:postgresql-mysql
  server: Server JWT auth { icon: scw:server }
}

compute: Computation unit { icon: scw:instance }

user -> gw
gw -> app.server: v1/app { class: secondary-edge }
gw -> data.server: v1/data { class: secondary-edge }
gw -> auth.server: v1/auth { class: secondary-edge }

app.server -> app.nats: Publish { class: info-edge }
app.nats -> app.worker: Consume
app.worker -> compute: ssh
compute -> mail: Notify end of computation { class: info-edge }
mail -> user { class: neutral-edge }
data.server -> data.s3
data.server -> auth.server: Verify token
`,
  },
  {
    id: 'environments',
    label: 'Dev / staging / prod',
    code: `# One colour per environment, so the promotion path reads at a glance.
ci: CI/CD pipeline { icon: scw:application }
registry: Container Registry { icon: scw:registry }

dev: Development {
  class: info
  k8s: Kubernetes Kapsule { icon: scw:kubernetes }
  db: Serverless SQL Database { icon: scw:serverless-db }
}

staging: Staging {
  class: warning
  k8s: Kubernetes Kapsule { icon: scw:kubernetes }
  db: Managed Database { icon: scw:rdb }
}

prod: Production {
  class: success
  lb: Load Balancer { icon: scw:lb }
  k8s: Kubernetes Kapsule { icon: scw:kubernetes }
  db: Managed Database { icon: scw:rdb }
}

ci -> registry: Push image
registry -> dev.k8s: Deploy on merge { class: info-edge }
registry -> staging.k8s: Deploy on tag { class: warning-edge }
registry -> prod.k8s: Deploy on approval { class: success-edge }

dev.k8s -> dev.db
staging.k8s -> staging.db
prod.lb -> prod.k8s
prod.k8s -> prod.db
`,
  },
  {
    id: 'disaster-recovery',
    label: 'Disaster recovery',
    code: `# Active region in green, standby region in neutral grey,
# replication dashed in blue, the failover path in red.
direction: right

users: Users { icon: scw:user; class: neutral }
dns: Domains and DNS { icon: scw:dns }

par: Paris (active) {
  class: success
  lb: Load Balancer { icon: scw:lb }
  app: Instances { icon: scw:instance }
  db: Managed Database (primary) { icon: scw:rdb }
  s3: Object Storage { icon: scw:object-storage }
}

ams: Amsterdam (standby) {
  class: neutral
  lb: Load Balancer { icon: scw:lb }
  app: Instances { icon: scw:instance }
  db: Managed Database (read replica) { icon: scw:rdb }
  s3: Object Storage { icon: scw:object-storage }
}

users -> dns
dns -> par.lb: Normal traffic { class: success-edge }
dns -> ams.lb: Failover { class: [danger-edge; dashed] }

par.lb -> par.app
par.app -> par.db
par.app -> par.s3
ams.lb -> ams.app
ams.app -> ams.db
ams.app -> ams.s3

par.db -> ams.db: Async replication { class: [info-edge; dashed] }
par.s3 -> ams.s3: Bucket replication { class: [info-edge; dashed] }
`,
  },
  {
    id: 'security-zones',
    label: 'Security zones',
    code: `# Trust levels as colours: red = exposed to the internet,
# yellow = filtered edge, green = private.
direction: right

visitors: Visitors { icon: scw:user; class: neutral }
egress: Internet (egress) { class: neutral }

exposed: Exposed {
  class: danger-outline
  edge: Edge Services { icon: scw:edge-services }
  waf: WAF { icon: scw:waf }
}

dmz: Filtered {
  class: warning
  lb: Load Balancer { icon: scw:lb }
  gw: Public Gateway { icon: scw:public-gateway }
}

private: Private Network {
  class: success
  icon: scw:private-network
  app: Instances { icon: scw:instance }
  db: Managed Database { icon: scw:rdb }
  secrets: Secret Manager { icon: scw:secret-manager }
}

visitors -> exposed.edge { class: danger-edge }
exposed.edge -> exposed.waf
exposed.waf -> dmz.lb: Filtered traffic { class: warning-edge }
dmz.lb -> private.app { class: success-edge }
private.app -> private.db
private.app -> private.secrets
private.app -> dmz.gw: Outbound only
dmz.gw -> egress { class: neutral-edge }
`,
  },
  {
    id: 'private-networks',
    label: 'Private Networks (new)',
    code: `internet: Internet
vpn: VPN { icon: scw:vpn }

region: Scaleway - Paris Region {
  par1: PAR-1 {
    icon: scw:zone
    gw: Public Gateway 172.16.0.2 { icon: scw:public-gateway }
    metal: Elastic Metal 172.16.0.3 { icon: scw:elastic-metal }
    xyz: Instance XYZ 172.16.20.4 { icon: scw:instance }
  }

  par2: PAR-2 {
    icon: scw:zone
    inst: Instance 172.16.0.4 { icon: scw:instance }
  }

  par3: PAR-3 {
    icon: scw:zone
    inst_a: Instance 172.16.0.5 { icon: scw:instance }
    inst_b: Instance 172.16.20.6 { icon: scw:instance }
  }

  vpc: VPC Default {
    icon: scw:vpc

    pna: Private Network A 172.16.0.0/22 { icon: scw:private-network }
    pnb: Private Network B 172.16.20.0/22 { icon: scw:private-network }

    vrouter: vRouter { icon: scw:router }
    routes: Route table {
      shape: sql_table
      "172.16.0.0/22": Private Network A {constraint: local subnet}
      "172.16.20.0/22": Private Network B {constraint: local subnet}
      "10.0.2.0/16": Instance XYZ {constraint: custom route to VPN}
      "0.0.0.0/0": Public Gateway {constraint: default route}
    }
  }
}

# Attaching to a private network is membership, not traffic — no arrowheads.
region.par1.gw -- region.vpc.pna
region.par1.metal -- region.vpc.pna
region.par2.inst -- region.vpc.pna
region.par3.inst_a -- region.vpc.pna

region.par1.xyz -- region.vpc.pnb
region.par3.inst_b -- region.vpc.pnb

region.vpc.pna -- region.vpc.vrouter
region.vpc.pnb -- region.vpc.vrouter
region.vpc.vrouter -- region.vpc.routes

# Traffic really does flow in a direction.
internet <-> region.par1.gw
internet -> vpn -> region.par1.xyz
`,
  },
  {
    id: 'h100-gpu-instances',
    label: 'H100 GPU Instances (new)',
    code: `kapsule: Kubernetes Kapsule {
  icon: scw:kubernetes

  cp: Dedicated Control Plane Instances { icon: scw:dedicated-control-plane }
  lb: Load Balancer { icon: scw:lb }

  pool: Pool {
    icon: scw:pool
    worker: Worker node {
      icon: scw:instance
      pod1: Pod
      pod2: Pod
    }
    vol: Block Storage Volume { icon: scw:block-storage }
  }

  gpupool: GPU Pool {
    icon: scw:pool
    gpuworker: GPU Worker node {
      icon: scw:instance-gpu
      pod: Pod
      operator: Nvidia GPU Operator
    }
    vol: Block Storage Volume { icon: scw:block-storage }
  }
}

standalone: Stand-alone GPU instances {
  gpu: Instances GPU {
    icon: scw:instance-gpu
    app: Container
  }
  vol: Block Storage Volume { icon: scw:block-storage }
  scratch: Scratch Storage { icon: scw:volume }
}

registries: Container registries {
  ngc: Nvidia NGC Registry
  own: Your Container Registry
  scwreg: Scaleway Container Registry { icon: scw:registry }
}

kapsule.cp -> kapsule.pool.worker
kapsule.cp -> kapsule.gpupool.gpuworker
kapsule.lb -> kapsule.pool.worker: Unlimited and free traffic
kapsule.lb -> kapsule.gpupool.gpuworker
kapsule.pool.worker <-> kapsule.pool.vol
kapsule.gpupool.gpuworker <-> kapsule.gpupool.vol

registries.ngc -> registries.scwreg
registries.own -> registries.scwreg
registries.scwreg -> kapsule.gpupool.gpuworker: Pull and deploy
registries.scwreg -> standalone.gpu: Pull and deploy

standalone.gpu <-> standalone.vol
standalone.gpu <-> standalone.scratch
`,
  },
  {
    id: 'interlink-self-hosted',
    label: 'Interlink Self Hosted (new)',
    code: `vpc1: Scaleway VPC 1 {
  icon: scw:vpc
  inst_a: Instance { icon: scw:instance }
  lb: Load Balancer { icon: scw:lb }
  pna: Private Network A { icon: scw:private-network }
  pnb: Private Network B { icon: scw:private-network }
  db: Database { icon: scw:rdb }
  inst_b: Instance { icon: scw:instance }
  vrouter: vRouter { icon: scw:router }
  il1: Interlink 1 { icon: scw:interlink }
  il2: Interlink 2 { icon: scw:interlink }
}

vpc2: Scaleway VPC 2 {
  icon: scw:vpc
  inst_a: Instance { icon: scw:instance }
  lb: Load Balancer { icon: scw:lb }
  pna: Private Network A { icon: scw:private-network }
  pnb: Private Network B { icon: scw:private-network }
  db: Database { icon: scw:rdb }
  inst_b: Instance { icon: scw:instance }
  vrouter: vRouter { icon: scw:router }
  il3: Interlink 3 { icon: scw:interlink }
  il4: Interlink 4 { icon: scw:interlink }
}

pop_a: Point of Presence A {
  scwrouter: Scaleway Router { icon: scw:router }
  cust: Customer Router
  other: Other Customer Router
}

pop_b: Point of Presence B {
  scwrouter: Scaleway Router { icon: scw:router }
  cust: Customer Router
  other: Other Customer Router
}

customer: Customer Infrastructure { icon: scw:user }

vpc1.inst_a -> vpc1.pna
vpc1.lb -> vpc1.pna
vpc1.db -> vpc1.pnb
vpc1.inst_b -> vpc1.pnb
vpc1.pna -> vpc1.vrouter
vpc1.pnb -> vpc1.vrouter
vpc1.vrouter -> vpc1.il1
vpc1.vrouter -> vpc1.il2

vpc2.inst_a -> vpc2.pna
vpc2.lb -> vpc2.pna
vpc2.db -> vpc2.pnb
vpc2.inst_b -> vpc2.pnb
vpc2.pna -> vpc2.vrouter
vpc2.pnb -> vpc2.vrouter
vpc2.vrouter -> vpc2.il3
vpc2.vrouter -> vpc2.il4

vpc1.il1 -> pop_a.scwrouter: Interlink resource
vpc1.il2 -> pop_b.scwrouter: Interlink resource
vpc2.il3 -> pop_a.scwrouter: Interlink resource
vpc2.il4 -> pop_b.scwrouter: Interlink resource

pop_a.scwrouter -> pop_a.cust: Dedicated connection
pop_a.scwrouter -> pop_a.other
pop_b.scwrouter -> pop_b.cust: Dedicated connection
pop_b.scwrouter -> pop_b.other

pop_a.cust -> customer: Last mile, colocation
pop_b.cust -> customer: Last mile, colocation
`,
  },
  {
    id: 'web-app',
    label: '3-tier web app',
    code: `vpc: Private Network {
  icon: scw:private-network

  lb: Load Balancer { icon: scw:lb }
  web1: Web Server { icon: scw:instance }
  web2: Web Server { icon: scw:instance }
  db: Managed Database { icon: scw:rdb }
  cache: Cache { icon: scw:redis }
}

storage: Object Storage { icon: scw:object-storage }
registry: Container Registry { icon: scw:registry }
dns: DNS { icon: scw:dns }

dns -> vpc.lb
vpc.lb -> vpc.web1
vpc.lb -> vpc.web2
vpc.web1 -> vpc.db
vpc.web2 -> vpc.db
vpc.web1 -> vpc.cache
vpc.web2 -> vpc.cache
vpc.web1 -> storage
registry -> vpc.web2
`,
  },
  {
    id: 'kubernetes',
    label: 'Kubernetes microservices',
    code: `vpc: Private Network {
  icon: scw:vpc

  lb: Load Balancer { icon: scw:lb }
  k8s: Kubernetes Kapsule { icon: scw:kubernetes }
}

dns: DNS { icon: scw:dns }
registry: Container Registry { icon: scw:registry }
db: Managed Database { icon: scw:rdb }
secrets: Secret Manager { icon: scw:secret-manager }

dns -> vpc.lb
vpc.lb -> vpc.k8s
registry -> vpc.k8s
vpc.k8s -> db
vpc.k8s -> secrets
`,
  },
  {
    id: 'serverless-api',
    label: 'Serverless API',
    code: `api: Serverless {
  icon: scw:functions

  fn: Functions { icon: scw:functions }
  jobs: Batch Jobs { icon: scw:serverless-jobs }
}

gw: API Gateway { icon: scw:api-gateway }
db: Serverless DB { icon: scw:serverless-db }
storage: Object Storage { icon: scw:object-storage }
iam: IAM { icon: scw:iam }

gw -> api.fn
api.fn -> db
api.fn -> storage
api.fn -> iam
api.jobs -> storage
`,
  },
  {
    id: 'data-pipeline',
    label: 'Data & analytics pipeline',
    code: `data: Data Platform {
  icon: scw:data-warehouse

  kafka: Managed Kafka { icon: scw:managed-kafka }
  search: Managed Search { icon: scw:managed-search-database }
  storage: Object Storage { icon: scw:object-storage }
}

iot: IoT Hub { icon: scw:iot }
cockpit: Cockpit Monitoring { icon: scw:cockpit }

iot -> data.kafka
data.kafka -> data.search
data.kafka -> data.storage
data.kafka -> cockpit
`,
  },
  {
    id: 'multi-cloud',
    label: 'Multi-cloud backup',
    code: `vpc: Private Network {
  icon: scw:private-network

  instance: App Server { icon: scw:instance }
  db: Managed Database { icon: scw:rdb }
}

storage: Primary Storage { icon: scw:object-storage }
aws: AWS S3 Backup { icon: https://api.iconify.design/logos/aws-s3.svg }
k8s: External Kubernetes { icon: https://api.iconify.design/logos/kubernetes.svg }

vpc.instance -> vpc.db
vpc.instance -> storage
storage -> aws
vpc.instance -> k8s
`,
  },
]

/** The palette reference comes first, set apart in the sidebar. */
export const REFERENCE_EXAMPLE_IDS = new Set([PALETTE_EXAMPLE.id])

export const EXAMPLES: Example[] = [
  PALETTE_EXAMPLE,
  ...DIAGRAM_EXAMPLES.toSorted((a, b) => a.label.localeCompare(b.label)),
]
