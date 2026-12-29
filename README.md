# KubernetesSubmissions

Repository for DevOps with Kubernetes (University of Helsinki) exercise submissions.

## Exercise namespace

Create the shared `exercises` namespace before applying the exercise manifests:

```bash
kubectl create namespace exercises
kubectl apply -f log_output/manifests
kubectl apply -f pingpong/manifests
```

The Log output and Ping-pong resources belong to the `exercises` namespace.
Future exercise applications should use this namespace as well, while the
project uses its own separate namespace. To inspect the applications:

```bash
kubectl get all,ingress -n exercises
```

On GKE, the shared Ingress in `pingpong/manifests/ingress.yaml` routes `/` to
Log output and `/pingpong` to Ping-pong. Both Services use container-native
load balancing, and Ping-pong answers `GET /` for the Ingress health check
without incrementing its counter. To publish images for amd64 GKE nodes before
applying the manifests, run from the repository root:

```bash
docker buildx build --platform linux/amd64 -t quietmid/ping-pong:0.1.6 --push ./pingpong
docker buildx build --platform linux/amd64 -t quietmid/log-generator:0.1.3 --push ./log_output/log-generator
docker buildx build --platform linux/amd64 -t quietmid/log-reader:0.1.6 --push ./log_output/log-reader
```

## Project namespace

Create the separate `project` namespace for the Todo application:

```bash
kubectl create namespace project
```

All project Deployments, Services, Ingresses, and PersistentVolumeClaims use
the `project` namespace. The PersistentVolume is cluster-scoped, so it cannot
be assigned to a namespace.

## Release tagging rule

After each exercise, create a GitHub Release whose tag is exactly the exercise number.

Exercise tag:
- [1.1](https://github.com/quietmid/KubernetesSubmissions/tree/1.1)
- [1.2](https://github.com/quietmid/KubernetesSubmissions/tree/1.2)
- [1.3](https://github.com/quietmid/KubernetesSubmissions/tree/1.3)
- [1.4](https://github.com/quietmid/KubernetesSubmissions/tree/1.4)
- [1.5](https://github.com/quietmid/KubernetesSubmissions/tree/1.5)
- [1.6](https://github.com/quietmid/KubernetesSubmissions/tree/1.6)
- [1.7](https://github.com/quietmid/KubernetesSubmissions/tree/1.7)
- [1.8](https://github.com/quietmid/KubernetesSubmissions/tree/1.8)
- [1.9](https://github.com/quietmid/KubernetesSubmissions/tree/1.9)
- [1.10](https://github.com/quietmid/KubernetesSubmissions/tree/1.10)
- [1.11](https://github.com/quietmid/KubernetesSubmissions/tree/1.11)
- [1.12](https://github.com/quietmid/KubernetesSubmissions/tree/1.12)
- [1.13](https://github.com/quietmid/KubernetesSubmissions/tree/1.13)
- [2.1](https://github.com/quietmid/KubernetesSubmissions/tree/2.1)
- [2.2](https://github.com/quietmid/KubernetesSubmissions/tree/2.2)
- [2.3](https://github.com/quietmid/KubernetesSubmissions/tree/2.3)
- [2.4](https://github.com/quietmid/KubernetesSubmissions/tree/2.4)
- [2.5](https://github.com/quietmid/KubernetesSubmissions/tree/2.5)
- [2.6](https://github.com/quietmid/KubernetesSubmissions/tree/2.6)
- [2.7](https://github.com/quietmid/KubernetesSubmissions/tree/2.7)
- [2.8](https://github.com/quietmid/KubernetesSubmissions/tree/2.8)
- [2.9](https://github.com/quietmid/KubernetesSubmissions/tree/2.9)
- [2.10](https://github.com/quietmid/KubernetesSubmissions/tree/2.10)
- [3.1](https://github.com/quietmid/KubernetesSubmissions/tree/3.1)



