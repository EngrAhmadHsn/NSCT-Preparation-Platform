# Game Engine, Game Loop and Asset Pipeline

A **game engine** supplies reusable runtime services — rendering, physics, input, audio, animation, assets and tooling — so a team can focus on game-specific behaviour. Unity's model organises a **scene** as a hierarchy of **GameObjects**; components attach data and behaviour (Transform, renderer, collider, scripts). **Prefabs** are reusable object templates. Unreal uses actors/components and a different object model, but the same separation of engine services and game code applies [1].

## The game loop

At runtime the engine repeatedly processes input, advances simulation, and renders. Unity's documented event order distinguishes `Update` (per rendered frame, variable `Time.deltaTime`) from `FixedUpdate` (fixed physics timestep). Read input and frame-dependent logic in `Update`; apply forces/physics in `FixedUpdate`; camera follow often runs after movement in `LateUpdate`. `deltaTime` makes motion frame-rate independent: `position += velocity * Time.deltaTime`. Physics queries and collision callbacks are tied to the fixed step, so mixing the two causes jitter or missed input [1][2].

```csharp
public class Mover : MonoBehaviour {
    public float speed = 5f;
    void Update() {
        float x = Input.GetAxisRaw("Horizontal");
        float z = Input.GetAxisRaw("Vertical");
        Vector3 d = new Vector3(x, 0, z).normalized;
        transform.position += d * speed * Time.deltaTime;
    }
}
```

For physics-driven movement, cache the input and apply `Rigidbody` velocity/forces in `FixedUpdate` instead of moving the Transform directly. The same loop discipline extends to spawning: instantiate from a pool, reset state on checkout, and return objects on death rather than destroying them during a combat spike.

## Asset pipeline

Source assets (FBX/Blender, PNG/TGA/PSD, WAV) are imported into engine-native formats. Import settings determine mesh scale/normals/rigs, texture sRGB/normal-map flags, compression, mipmaps, audio load type and platform overrides. Use texture atlases/sprite sheets to reduce draw calls, sensible LODs and occlusion, compressed audio appropriate to use, and addressable/bundle strategies for memory and download size. Keep source files outside the runtime build but under version control; use meta/GUID-stable workflows and avoid committing generated Library-style caches [2].

**Object pooling** reuses bullets/effects instead of repeated instantiate/destroy, reducing allocation spikes. Profile on target hardware: CPU frame time, GPU frame time, memory, loading and thermal throttling matter more than editor FPS.

## Common pitfalls

- Frame-rate-dependent movement because `deltaTime` is omitted.
- Physics in `Update` and camera in the wrong order, producing jitter.
- Huge uncompressed textures/audio and no platform-specific import settings.
- Instantiating/destroying effects every frame in hot paths.
- Measuring performance only in the editor on a development PC.

## Sources

- [Unity Manual](https://docs.unity3d.com/Manual/index.html)
- [Unity — Order of execution for event functions](https://docs.unity3d.com/Manual/ExecutionOrder.html)
- [Unity Learn](https://learn.unity.com/)