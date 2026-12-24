import * as THREE from 'three';
import { poseFor } from './Animations';
import { applyPose } from './Pose';
import type { Frame } from './Frame';
import type { GameView } from './GameView';
import { FOCUS, type Replay } from './Replay';
export class PlayerAnimation {
  private yaw: number[] = [];
  private wasAir: boolean[] = [];
  private squash: number[] = [];

  constructor(private view: GameView) {
    this.yaw = view.match.players.map((p) => (p.team === 0 ? Math.PI : 0));
  }
  update(frame: Frame, dt: number, realDt: number, time: number, replay: Replay | null): void {
    const view = this.view;
    const m = view.match;
    const posing = view.cinematics.posing;
    const solo = view.cinematics.solo;
    const star = view.director.spotlight ? view.focusId : -1;
    view.batch.rigs.forEach((rig, i) => {
      if (i >= m.players.length) return;
      const a = frame.actors[i];
      const p = m.players[i];
      const net = p.team === 0 ? Math.PI : 0;
      const attacking = frame.attacking === p.team;
      const posed = posing === i;
      const { pose, face, snap } = poseFor(a, {
        time: replay ? replay.index / 60 : time,
        id: i,
        blocking: Math.abs(a.z) < 1.4 && !attacking,
        power: posed ? 1 : 0,
        style: view.cinematics.pose,
      });
      if (!posed && m.beach && m.phase === 'serve' && !p.team && m.beachCall && p.id !== m.serverId) {
        pose.aLx = 0.88;
        pose.aLz = -0.22;
        pose.fLz = m.beachCall * 0.95;
      }
      if (!posed && rig.look.leftHand && (a.anim === 'spike' || a.anim === 'serve')) {
        [pose.aLx, pose.aRx] = [pose.aRx, pose.aLx];
        [pose.aLz, pose.aRz] = [-pose.aRz, -pose.aLz];
        [pose.fL, pose.fR] = [pose.fR, pose.fL];
        [pose.fLz, pose.fRz] = [-pose.fRz, -pose.fLz];
        pose.twist *= -1;
      }
      if (!posed && a.anim === 'cheer') {
        const style = !p.team && m.celebrate ? m.celebrate - 1 : p.name.charCodeAt(0) % 3;
        if (style === 0) {
          pose.aLx = -0.6;
          pose.aRx = -2.75 + 0.3 * Math.sin(time * 14);
        }
        if (style === 1) {
          pose.aLz = 1.48;
          pose.aRz = -1.48;
          pose.twist = 0.19 * Math.sin(time * 7);
        }
      }
      // die Fähigkeiten-Pose schnappt trotz Zeitlupe sofort ein
      if (view.entrance) {
        pose.aRx = Math.sin(time * 11 + i);
        pose.lL = -pose.aRx * 0.65;
        pose.lR = -pose.lL;
      }
      if (p.id === frame.blocker && a.y > 0 && Math.abs(a.z) < 1.4) pose.aLz = pose.aRz = -frame.lean * 0.45;
      if (!posed && a.y <= 0.05 && this.squash[i] > 0) {
        const flex = 0.46 * Math.sin((this.squash[i] / 0.18) * Math.PI);
        pose.y -= 0.24 * flex;
        pose.sL += flex;
        pose.sR += flex;
        pose.lL -= flex * 0.55;
        pose.lR -= flex * 0.55;
        pose.spine += flex * 0.28;
      }
      // Die Armkorrektur der Nahaufnahme darf nicht in der nächsten Pose bleiben.
      rig.joints.armR.rotation.y = rig.joints.armL.rotation.y = 0;
      applyPose(rig, pose, replay ? 1 : 1 - Math.exp(-(posed ? realDt : dt) * snap));
      const awake = m.momentum.awake[p.team] > 0;
      const fire = m.momentum.hot(p.team);
      const fallen = star === i && p.team === 1 && m.phase === 'over' && m.rules.sets[0] > m.rules.sets[1];
      if (fallen) {
        const slump = Math.min(1, Math.max(0, (1.8 - view.focusTime) * 1.6));
        rig.joints.spine.rotation.x = 0.12 + 0.45 * slump;
        rig.joints.neck.rotation.x = 0.18 * slump;
        rig.joints.armL.rotation.z = 0.13;
        rig.joints.armR.rotation.z = -0.13;
        rig.joints.body.position.y = 0.97 - 0.22 * slump;
        rig.joints.shinL.rotation.x = slump;
        rig.joints.legL.rotation.x = -slump;
      }
      rig.energy = awake ? 2 : fire ? 1 : 0;
      rig.bounce(a.vy, time);
      if (fire && i % 6 === 0) view.arena.excite(0.03);
      if (star === i && a.anim === 'cheer') rig.joints.neck.rotation.x = 0;
      rig.setExpression(
        fallen
          ? view.focusTime > 1.4
            ? 'shocked'
            : 'blank'
          : awake
            ? 'aura'
            : a.anim === 'spike'
              ? 'roar'
              : star === i && p.team === 1
                ? 'grin'
                : a.anim === 'block'
                  ? 'teeth'
                  : a.anim === 'dive'
                    ? 'sweat'
                    : p.exhausted && a.anim === 'idle'
                      ? 'sweat'
                      : face,
      );
      let want = Math.atan2(frame.ball.x - a.x, frame.ball.z - a.z);
      // grundsätzlich zum Netz ausgerichtet, zum Ball hin leicht gedreht
      let diff = Math.atan2(Math.sin(want - net), Math.cos(want - net));
      diff = Math.max(-1.1, Math.min(1.1, diff));
      if (a.anim === 'run' && Math.hypot(a.vx, a.vz) > 3.2)
        diff =
          Math.atan2(Math.sin(Math.atan2(a.vx, a.vz) - net), Math.cos(Math.atan2(a.vx, a.vz) - net)) * 0.65;
      if (a.anim === 'cheer' && p.team === 0) diff = Math.PI * 0.85;
      want = star === i ? 0 : net + (solo === i || (view.entrance && p.team) ? 0 : diff);
      this.yaw[i] +=
        Math.atan2(Math.sin(want - this.yaw[i]), Math.cos(want - this.yaw[i])) *
        (replay ? 1 : Math.min(1, star === i ? realDt * 21 : dt * 11));
      const air = a.y > 0.05;
      if (this.wasAir[i] && !air) this.squash[i] = 0.18;
      this.wasAir[i] = air;
      this.squash[i] = Math.max(0, (this.squash[i] ?? 0) - dt);
      // Squash & Stretch
      const stretch = air
        ? 1 + Math.max(-0.03, Math.min(0.04, a.vy * 0.012))
        : 1 - Math.sin((this.squash[i] / 0.18) * Math.PI) * 0.065;
      const size = (replay ? rig.look.scale : p.scale) * 0.96;
      rig.root.scale.set(
        (size * (2 - stretch) + size) / 2,
        size * stretch,
        (size * (2 - stretch) + size) / 2,
      );
      if (solo >= 0 && solo !== i) rig.root.scale.setScalar(0);
      if (star >= 0 && i !== star && Math.hypot(a.x - frame.actors[star].x, a.z - frame.actors[star].z) < 3.5)
        rig.root.scale.setScalar(0);
      rig.root.position.set(a.x, a.y, a.z + (p.team ? -6 : 6) * (view.entrance / 2) ** 2);
      rig.root.rotation.y = this.yaw[i];
      if (view.director.mode === 'menu') {
        if (p.team) rig.root.scale.setScalar(0);
        else {
          const tight = view.renderer.camera.aspect < 1;
          const col = i % 3;
          rig.root.position.set((tight ? 0.8 : 1.05) * (col - 1) + (i < 3 ? 0 : 0.4), 0, i < 3 ? 5.8 : 4.7);
          rig.joints.body.position.y = 1.04;
          rig.joints.legL.rotation.x = rig.joints.legR.rotation.x = -0.08;
          rig.joints.shinL.rotation.x = rig.joints.shinR.rotation.x = 0.14;
          rig.root.rotation.y = (1 - col) * 0.24;
          rig.setExpression(i % 2 ? 'grin' : 'determined');
          rig.joints.armR.rotation.z = -0.24;
          rig.joints.foreR.rotation.x = i % 3 === 0 ? -2.3 : -0.55;
          rig.joints.armL.rotation.z = 0.16;
        }
      }
      if (replay) {
        if (replay.impact.playerId === i) {
          replay.reach(rig, frame.ball, rig.look.leftHand);
          if (replay.focused) {
            // Anspannung: feines Zittern, erst konzentriert, dann brennender Blick
            const u = (replay.t - FOCUS[0]) / (FOCUS[1] - FOCUS[0]);
            rig.root.position.x += Math.sin(replay.t * 95) * 0.005 * u;
            rig.setExpression(u < 0.4 ? 'determined' : 'aura');
          } else if (replay.t >= FOCUS[1]) rig.setExpression('roar');
        } else if (replay.occludes(view.renderer.camera, i, new THREE.Vector3(a.x, a.y + 1.4, a.z)))
          rig.root.scale.setScalar(0);
      }
    });
    view.batch.update();
  }
}
