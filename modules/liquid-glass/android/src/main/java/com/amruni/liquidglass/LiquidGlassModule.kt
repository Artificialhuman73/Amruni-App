package com.amruni.liquidglass

import android.graphics.Color
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class LiquidGlassModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LiquidGlass")

    // 2: blur and refraction. 1: blur only. 0: the app draws a solid bar instead.
    Constant("level") {
      when {
        Build.VERSION.SDK_INT >= 33 -> 2
        Build.VERSION.SDK_INT >= 31 -> 1
        else -> 0
      }
    }

    View(GlassTargetView::class) {
      Name("GlassTarget")
      Prop("name") { view: GlassTargetView, name: String -> view.name = name }
    }

    View(GlassView::class) {
      Name("Glass")
      Prop("target") { view: GlassView, v: String -> view.target = v }
      Prop("blur") { view: GlassView, v: Float -> view.blur = v }
      Prop("depth") { view: GlassView, v: Float -> view.depth = v }
      Prop("bend") { view: GlassView, v: Float -> view.bend = v }
      Prop("shine") { view: GlassView, v: Float -> view.shine = v }
      Prop("tint") { view: GlassView, v: String -> view.tint = Color.parseColor(v) }
      OnViewDidUpdateProps { view: GlassView -> view.changed() }
    }
  }
}
