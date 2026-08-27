export interface Example {
  id: string
  label: string
  code: string
}

export const EXAMPLES: Example[] = [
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
aws: AWS S3 Backup { icon: https://api.iconify.design/logos:aws-s3.svg }
k8s: External Kubernetes { icon: https://api.iconify.design/logos:kubernetes.svg }

vpc.instance -> vpc.db
vpc.instance -> storage
storage -> aws
vpc.instance -> k8s
`,
  },
]
