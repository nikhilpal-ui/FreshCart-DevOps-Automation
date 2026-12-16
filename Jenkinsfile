
pipeline {
  agent any

  environment {
    API_IMAGE = 'freshcart-api'
    WEB_IMAGE = 'freshcart-web'
    IMAGE_TAG = "ci-${BUILD_NUMBER}"
    K8S_NAMESPACE = 'freshcart'
    DEBUG_POD = 'node-debugger-desktop-control-plane-tlrgw'
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Install dependencies') {
      steps {
        sh 'cd backend && npm install'
        sh 'cd frontend && npm install'
      }
    }

    stage('API tests') {
      steps {
        sh 'cd backend && npm test'
      }
    }

    stage('Frontend build') {
      steps {
        sh 'cd frontend && npm run build'
      }
    }

    stage('Build Docker images') {
      steps {
        sh 'docker build -t $API_IMAGE:$IMAGE_TAG ./backend'
        sh 'docker build -t $WEB_IMAGE:$IMAGE_TAG ./frontend'
      }
    }

    stage('Export API image') {
      steps {
        sh 'docker save -o freshcart-api.tar $API_IMAGE:$IMAGE_TAG'
      }
    }

    stage('Transfer and import API image') {
      steps {
        withCredentials([
          file(credentialsId: 'kubeconfig-local', variable: 'KUBECONFIG')
        ]) {
          sh '''
            set -eu

            kubectl wait --for=condition=Ready \
              pod/$DEBUG_POD -n default --timeout=30s

            kubectl cp freshcart-api.tar \
              default/$DEBUG_POD:/host/tmp/freshcart-api.tar

            kubectl exec -n default $DEBUG_POD -- \
              chroot /host /usr/local/bin/ctr \
              -n k8s.io images import /tmp/freshcart-api.tar

            kubectl exec -n default $DEBUG_POD -- \
              chroot /host /usr/local/bin/ctr \
              -n k8s.io images ls -q | grep -F \
              "docker.io/library/$API_IMAGE:$IMAGE_TAG"
          '''
        }
      }
    }

    stage('Deploy API to Kubernetes') {
      steps {
        withCredentials([
          file(credentialsId: 'kubeconfig-local', variable: 'KUBECONFIG')
        ]) {
          sh '''
            set -eu

            kubectl set image deployment/freshcart-api \
              api=$API_IMAGE:$IMAGE_TAG \
              -n $K8S_NAMESPACE

            kubectl rollout status deployment/freshcart-api \
              -n $K8S_NAMESPACE --timeout=180s
          '''
        }
      }
    }
  }

  post {
    success {
      echo 'FreshCart CI/CD pipeline completed successfully.'
    }
    failure {
      echo 'Pipeline failed. Check logs and deployment status.'
    }
    always {
      echo "Build: ${BUILD_NUMBER}"
    }
  }
}
