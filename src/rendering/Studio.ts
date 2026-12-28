import { PerspectiveCamera, Scene, type WebGLRenderer } from 'three';
import type { CarId } from './cars';
import { CarView } from './cars/CarView';
import { addLights, createRenderer } from './World';
import { installBend } from './world/bend';
import { skyReflections } from './world/sky';

/** Photographs the cars for the menu, each one only once and before it is asked for. */
export class Studio {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(14.6, 1, 0.1, 60);
  private readonly renderer: WebGLRenderer;
  private readonly photos = new Map<CarId, HTMLCanvasElement>();
  /** Kept until the last photo, because throwing a car away also throws away its shaders. */
  private readonly posed: CarView[] = [];

  constructor(
    private readonly width: number,
    private readonly height: number,
  ) {
    installBend();
    this.renderer = createRenderer(document.createElement('canvas'), true);
    // Twice the size, scaled down afterwards, for smooth edges.
    this.renderer.setSize(width * 2, height * 2, false);
    this.scene.environment = skyReflections(this.renderer);
    addLights(this.scene).intensity = 1.6;
    this.camera.aspect = width / height;
    // From behind and to the side, the way the car is seen in the race.
    this.camera.position.set(-6.2, 3.6, 21.5);
    this.camera.lookAt(0, 0.98, 10);
    this.camera.updateProjectionMatrix();
  }

  photo(id: CarId): HTMLCanvasElement {
    const known = this.photos.get(id);
    if (known) return known;
    return this.shoot(id, this.pose(id));
  }

  /**
   * Prepares the cars one by one in the background, so that changing cars never waits. While
   * `busy` the graphics card belongs to the race.
   */
  async prepare(ids: readonly CarId[], busy: () => boolean): Promise<void> {
    for (const id of ids) {
      do await new Promise((resolve) => setTimeout(resolve, 30));
      while (busy());
      if (this.photos.has(id)) continue;
      const car = this.pose(id);
      await this.renderer.compileAsync(car.group, this.camera, this.scene);
      if (!this.photos.has(id)) this.shoot(id, car);
    }
    // Every photo is taken: give the graphics memory back to the race.
    for (const car of this.posed) car.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private pose(id: CarId): CarView {
    const car = new CarView(id, true);
    // Behind the starting point of the road, where nothing bends.
    car.group.position.z = 10;
    this.posed.push(car);
    return car;
  }

  private shoot(id: CarId, car: CarView): HTMLCanvasElement {
    this.scene.add(car.group);
    this.renderer.render(this.scene, this.camera);
    const photo = document.createElement('canvas');
    photo.width = this.width;
    photo.height = this.height;
    photo.getContext('2d')?.drawImage(this.renderer.domElement, 0, 0, this.width, this.height);
    this.scene.remove(car.group);
    this.photos.set(id, photo);
    return photo;
  }
}
