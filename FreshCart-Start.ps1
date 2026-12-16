while ($true) {
    kubectl port-forward -n freshcart svc/freshcart-web 8085:80
    Write-Host "Reconnecting in 3 seconds..."
    Start-Sleep -Seconds 3
}