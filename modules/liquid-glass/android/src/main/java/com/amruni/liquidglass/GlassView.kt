package com.amruni.liquidglass

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Outline
import android.graphics.Paint
import android.graphics.RenderEffect
import android.graphics.RenderNode
import android.graphics.RuntimeShader
import android.graphics.Shader
import android.os.Build
import android.view.ViewTreeObserver
import androidx.annotation.RequiresApi
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/**
 * A capsule of glass. It redraws the screen behind it, blurred and a little
 * more saturated, then bends it through a rounded edge the way a thick lens
 * would, and lights the rim. Before Android 13 there are no runtime shaders,
 * so the edge is not bent; before Android 12 nothing is drawn here at all.
 */
class GlassView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var target = ""
  var blur = 8f
  var depth = 18f
  var bend = 26f
  var shine = 1f
  var tint = Color.TRANSPARENT

  private val node: RenderNode? = if (Build.VERSION.SDK_INT >= 31) RenderNode("glass") else null
  private var shader: Any? = null
  private val fill = Paint()
  private val here = IntArray(2)
  private val there = IntArray(2)
  private var stale = true

  /**
   * Re-recording the node before the frame is drawn keeps the glass in step
   * with whatever moved. Calling invalidate() here would ask for another
   * frame, for ever.
   */
  private val beforeDraw = ViewTreeObserver.OnPreDrawListener {
    if (isShown) record()
    true
  }

  init { setWillNotDraw(false) }

  fun changed() { stale = true; invalidate() }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) { super.onSizeChanged(w, h, oldw, oldh); stale = true }
  override fun onAttachedToWindow() { super.onAttachedToWindow(); viewTreeObserver.addOnPreDrawListener(beforeDraw) }
  override fun onDetachedFromWindow() { viewTreeObserver.removeOnPreDrawListener(beforeDraw); super.onDetachedFromWindow() }

  private fun record() {
    val glass = node ?: return
    if (Build.VERSION.SDK_INT < 31 || width == 0 || height == 0) return
    val from = GlassTargetView.all[target]?.get() ?: return
    val behind = from.content ?: return
    if (!behind.hasDisplayList()) return
    if (stale) { style(glass); stale = false }
    getLocationInWindow(here)
    from.getLocationInWindow(there)
    val rec = glass.beginRecording()
    try {
      rec.translate((there[0] - here[0]).toFloat(), (there[1] - here[1]).toFloat())
      rec.drawRenderNode(behind)
    } finally { glass.endRecording() }
  }

  @RequiresApi(31)
  private fun style(glass: RenderNode) {
    val d = resources.displayMetrics.density
    val radius = minOf(width, height) / 2f
    glass.setPosition(0, 0, width, height)
    glass.setOutline(Outline().apply { setRoundRect(0, 0, width, height, radius) })
    glass.setClipToOutline(true)
    val vivid = RenderEffect.createColorFilterEffect(ColorMatrixColorFilter(ColorMatrix().apply { setSaturation(1.5f) }))
    val soft = if (blur > 0f) RenderEffect.createBlurEffect(blur * d, blur * d, vivid, Shader.TileMode.CLAMP) else vivid
    if (Build.VERSION.SDK_INT >= 33) {
      val lens = (shader as? RuntimeShader) ?: RuntimeShader(LENS).also { shader = it }
      lens.setFloatUniform("size", width.toFloat(), height.toFloat())
      lens.setFloatUniform("radius", radius)
      lens.setFloatUniform("depth", minOf(depth * d, radius))
      lens.setFloatUniform("bend", bend * d)
      lens.setFloatUniform("shine", shine)
      lens.setFloatUniform("line", d)
      lens.setColorUniform("tint", tint)
      glass.setRenderEffect(RenderEffect.createChainEffect(RenderEffect.createRuntimeShaderEffect(lens, "screen"), soft))
    } else {
      glass.setRenderEffect(soft)
    }
  }

  override fun onDraw(canvas: Canvas) {
    val glass = node
    if (Build.VERSION.SDK_INT >= 31 && glass != null && canvas.isHardwareAccelerated) {
      if (!glass.hasDisplayList()) record()
      if (glass.hasDisplayList()) canvas.drawRenderNode(glass)
      if (Build.VERSION.SDK_INT < 33) {
        fill.color = tint
        val r = minOf(width, height) / 2f
        canvas.drawRoundRect(0f, 0f, width.toFloat(), height.toFloat(), r, r, fill)
      }
    }
    super.onDraw(canvas)
  }

  private companion object {
    const val LENS = """
      uniform shader screen;
      uniform float2 size;
      uniform float radius;
      uniform float depth;
      uniform float bend;
      uniform float shine;
      uniform float line;
      layout(color) uniform half4 tint;

      float edge(float2 p) {
        float2 q = abs(p) - (size * 0.5 - radius);
        return length(max(q, float2(0.0))) + min(max(q.x, q.y), 0.0) - radius;
      }
      float2 outward(float2 p) {
        float2 q = abs(p) - (size * 0.5 - radius);
        float2 s = float2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
        if (q.x > 0.0 && q.y > 0.0) return s * normalize(q);
        return q.x > q.y ? float2(s.x, 0.0) : float2(0.0, s.y);
      }
      half4 main(float2 at) {
        float2 p = at - size * 0.5;
        float d = edge(p);
        if (d > 0.0) return half4(0.0);
        float2 n = outward(p);
        // How far up the curved shoulder of the glass we are: 0 on the flat, 1 at the rim.
        float t = clamp(1.0 + d / depth, 0.0, 1.0);
        float push = (1.0 - sqrt(max(0.0, 1.0 - t * t))) * bend;
        // Glass spreads colours a little where it bends light hardest.
        half4 mid = screen.eval(at - n * push);
        half r = screen.eval(at - n * push * 1.07).r;
        half b = screen.eval(at - n * push * 0.93).b;
        half3 c = half3(r, mid.g, b);
        // The tint thins towards the rim, so the bent edge stays clear.
        c = mix(c, tint.rgb, tint.a * (1.0 - 0.6 * t * t));
        // Light from the top left catches the near rim and, more softly, the far one.
        float lit = dot(n, normalize(float2(-0.55, -0.85)));
        float rim = smoothstep(-1.6 * line, -0.2 * line, d);
        float glow = smoothstep(-depth * 0.8, 0.0, d);
        // Light added to a white page cannot be seen, so the shoulder also shades a little.
        c *= 1.0 - 0.10 * glow * glow - 0.05 * rim * max(-lit, 0.0);
        c += half3(shine * (rim * (0.16 + 0.62 * max(lit, 0.0) + 0.34 * max(-lit, 0.0)) + glow * 0.07 * abs(lit)));
        half a = half(clamp(-d / line * 1.5, 0.0, 1.0));
        return half4(clamp(c, 0.0, 1.0) * a, a);
      }
    """
  }
}
