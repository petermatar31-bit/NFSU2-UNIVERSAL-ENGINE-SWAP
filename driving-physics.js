// Original arcade handling model for NEED FOR LEBANON,RACING WORLD.
// World coordinates are metres x 10, matching street-game.js.
export function stepDrivingPhysics(player, input, tune, dt, roadGrip = true) {
  const step = Math.min(Math.max(dt, 0), 1 / 30);
  const maxSpeed = 150 + tune.horsepower * 0.34;
  const speed = player.speed || 0;
  const throttle = input.accelerate ? 1 : 0;
  const brake = input.brake ? 1 : 0;
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const handbrake = Boolean(input.handbrake);
  const forward = Math.sign(speed || (brake ? -1 : 1));

  // Progressive throttle and braking give the car weight instead of instant speed changes.
  if (throttle) {
    const tractionFactor = 1 - Math.min(Math.abs(speed) / maxSpeed, 0.88) * 0.42;
    player.speed += (maxSpeed / 3.1) * tractionFactor * step;
  }
  if (brake) {
    if (speed > 3) player.speed -= (maxSpeed / 1.45) * step;
    else player.speed -= (maxSpeed / 4.8) * step;
  }
  if (!throttle && !brake) player.speed *= Math.pow(0.991, step * 60);
  player.speed = Math.max(-52, Math.min(maxSpeed, player.speed));

  const speedRatio = Math.min(1, Math.abs(player.speed) / maxSpeed);
  const steeringAuthority = 0.18 + speedRatio * 0.88;
  const grip = roadGrip ? 1 : 0.42;
  const driftGrip = handbrake ? 0.12 : 1;
  const steerRate = (0.62 + speedRatio * 0.7) * steeringAuthority;
  player.angle += steer * steerRate * step * forward;

  // Lateral velocity creates controlled cornering and handbrake slides.
  const lateralTarget = steer * speedRatio * (handbrake ? 0.72 : 0.2) * Math.abs(player.speed);
  player.lateralSpeed = player.lateralSpeed || 0;
  player.lateralSpeed += (lateralTarget - player.lateralSpeed) * Math.min(1, (handbrake ? 2.4 : 7.5) * grip * step);
  player.lateralSpeed *= Math.pow(driftGrip, step * 5);

  const cos = Math.cos(player.angle);
  const sin = Math.sin(player.angle);
  const nextX = player.x + (cos * player.speed - sin * player.lateralSpeed) * step;
  const nextY = player.y + (sin * player.speed + cos * player.lateralSpeed) * step;

  if (roadGrip) {
    player.x = nextX;
    player.y = nextY;
  } else {
    player.speed *= Math.pow(0.76, step * 8);
    player.lateralSpeed *= Math.pow(0.42, step * 8);
    player.x += (nextX - player.x) * 0.45;
    player.y += (nextY - player.y) * 0.45;
  }

  return {
    speedRatio,
    drifting: Math.abs(player.lateralSpeed) > 9 && speedRatio > 0.2,
    gear: player.speed < -2 ? -1 : Math.min(6, Math.max(1, Math.floor(speedRatio * 6) + 1))
  };
}
