class OrbitControls {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.target = new THREE.Vector3();
    this.enableDamping = false;
    this.dampingFactor = 0.05;
    this.enabled = true;
    this.minDistance = 0;
    this.maxDistance = Infinity;
    this.maxPolarAngle = Math.PI;
    this.screenSpacePanning = true;

    let isMouseDown = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    domElement.addEventListener('mousedown', (e) => {
      isMouseDown = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    });

    domElement.addEventListener('mousemove', (e) => {
      if (!isMouseDown) return;
      const deltaX = e.clientX - lastMouseX;
      const deltaY = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;

      // Rotate camera around target
      const radius = camera.position.distanceTo(this.target);
      const theta = Math.atan2(camera.position.x - this.target.x, camera.position.z - this.target.z);
      const phi = Math.acos((camera.position.y - this.target.y) / radius);

      // Rotate horizontally
      const newTheta = theta - deltaX * 0.01;
      // Rotate vertically (invertiert die Y-Achse für natürlichere Steuerung)
      const newPhi = Math.max(0.1, Math.min(Math.PI - 0.1, phi - deltaY * 0.01));

      camera.position.x = this.target.x + radius * Math.sin(newPhi) * Math.sin(newTheta);
      camera.position.y = this.target.y + radius * Math.cos(newPhi);
      camera.position.z = this.target.z + radius * Math.sin(newPhi) * Math.cos(newTheta);

      camera.lookAt(this.target);
    });

    domElement.addEventListener('mouseup', () => {
      isMouseDown = false;
    });

    domElement.addEventListener('wheel', (e) => {
      const zoomSpeed = 0.1;
      const direction = e.deltaY > 0 ? 1 : -1;
      const distance = camera.position.distanceTo(this.target);
      const newDistance = Math.max(
        this.minDistance,
        Math.min(this.maxDistance, distance * (1 + direction * zoomSpeed))
      );
      
      const ratio = newDistance / distance;
      camera.position.sub(this.target).multiplyScalar(ratio).add(this.target);
    });
  }

  update() {
    // No update needed for this simple implementation
  }
}