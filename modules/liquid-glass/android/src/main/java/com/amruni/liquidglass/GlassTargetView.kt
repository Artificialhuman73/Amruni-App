package com.amruni.liquidglass

import android.content.Context
import android.graphics.Canvas
import android.graphics.RenderNode
import android.os.Build
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import java.lang.ref.WeakReference

/**
 * What the glass looks through to. Its children are drawn once into a
 * RenderNode, and that same node is what the glass draws again behind itself,
 * so nothing is copied to a bitmap and scrolling stays on the GPU.
 */
class GlassTargetView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var name: String = ""
    set(value) {
      if (field == value) return
      drop(field)
      field = value
      if (isAttachedToWindow) all[value] = WeakReference(this)
    }

  internal val content: RenderNode? = if (Build.VERSION.SDK_INT >= 31) RenderNode("glass-target") else null

  override fun dispatchDraw(canvas: Canvas) {
    val node = content
    if (Build.VERSION.SDK_INT < 31 || node == null || !canvas.isHardwareAccelerated || width == 0 || height == 0) {
      super.dispatchDraw(canvas)
      return
    }
    node.setPosition(0, 0, width, height)
    val rec = node.beginRecording()
    try { super.dispatchDraw(rec) } finally { node.endRecording() }
    canvas.drawRenderNode(node)
  }

  override fun onAttachedToWindow() { super.onAttachedToWindow(); if (name.isNotEmpty()) all[name] = WeakReference(this) }
  override fun onDetachedFromWindow() { drop(name); super.onDetachedFromWindow() }
  private fun drop(key: String) { if (all[key]?.get() === this) all.remove(key) }

  companion object { internal val all = HashMap<String, WeakReference<GlassTargetView>>() }
}
