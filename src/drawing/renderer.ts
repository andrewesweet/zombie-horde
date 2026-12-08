import {
  Container,
  Graphics,
  Sprite,
  BitmapText,
  Texture,
  WebGLRenderer,
} from "pixi.js";
import type { Label, Layer, Scene, Shape } from "../game/scene.js";
import { field } from "../game/state.js";

// Display objects are made once and reused: a frame only moves and tints them.
function pool<Item extends Container, Value>(
  parent: Container,
  create: () => Item,
  apply: (item: Item, value: Value) => void,
): (values: readonly Value[]) => void {
  const items: Item[] = [];
  return (values) => {
    while (items.length < values.length) {
      items.push(parent.addChild(create()));
    }
    for (const [index, item] of items.entries()) {
      show(item, values[index], apply);
    }
  };
}

function show<Item extends Container, Value>(
  item: Item,
  value: Value | undefined,
  apply: (item: Item, value: Value) => void,
): void {
  item.visible = value !== undefined;
  if (value !== undefined) apply(item, value);
}

type Textures = Record<Shape["shape"], Texture>;

function textures(renderer: WebGLRenderer): Textures {
  const bake = (graphics: Graphics) =>
    renderer.generateTexture({ target: graphics, resolution: 2 });
  return {
    box: Texture.WHITE,
    disc: bake(new Graphics().circle(32, 32, 32).fill("#ffffff")),
    ring: bake(
      new Graphics().circle(32, 32, 30).stroke({ color: "#ffffff", width: 3 }),
    ),
  };
}

function layer(stage: Container, bank: Textures): (value: Layer) => void {
  const shapes = pool(
    stage.addChild(new Container()),
    () => new Sprite({ anchor: 0.5 }),
    (sprite, shape: Shape) => {
      sprite.texture = bank[shape.shape];
      sprite.position.set(shape.x, shape.y);
      sprite.setSize(shape.w, shape.h);
      sprite.tint = shape.color;
      sprite.alpha = shape.alpha;
    },
  );
  const labels = pool(
    stage.addChild(new Container()),
    () =>
      new BitmapText({
        style: {
          fontFamily: "system-ui, sans-serif",
          fontWeight: "700",
          fill: "#ffffff",
        },
      }),
    (text, label: Label) => {
      text.text = label.text;
      text.style.fontSize = label.size;
      text.anchor.set(label.align, 0.5);
      text.position.set(label.x, label.y);
      text.tint = label.color;
      text.alpha = label.alpha;
    },
  );
  return (value) => {
    shapes(value.shapes);
    labels(value.labels);
  };
}

export async function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer();
  await renderer.init({
    canvas,
    width: field.width,
    height: field.height,
    backgroundAlpha: 1,
    background: "#000000",
    antialias: false,
    autoDensity: false,
  });
  const stage = new Container();
  const bank = textures(renderer);
  const road = layer(stage, bank);
  const over = layer(stage, bank);
  return {
    // scale is device pixels for each field point.
    resize(scale: number): void {
      renderer.resize(field.width * scale, field.height * scale);
      stage.scale.set(scale);
    },
    draw(scene: Scene): void {
      road(scene.road);
      over(scene.over);
      renderer.render(stage);
    },
  };
}
