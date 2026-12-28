package com.amruni.feel

import android.content.Context
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * One crisp pulse in five strengths. expo-haptics plays its soft, light and selection pulses as the
 * same faint 50 ms buzz on Android, so nothing could build up.
 */
class FeelModule : Module() {
  /** `scale` is for phones with a precise motor, `ms` and `level` (1 to 255) for the rest. */
  private enum class Kind(val scale: Float, val ms: Long, val level: Int) {
    TICK(0.3f, 10, 60),
    SOFT(0.55f, 14, 95),
    LIGHT(0.45f, 18, 135),
    MEDIUM(0.7f, 24, 190),
    HEAVY(1f, 32, 255),
  }

  private val vibrator: Vibrator? by lazy {
    val context = appContext.reactContext
    if (Build.VERSION.SDK_INT >= 31) {
      (context?.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
    } else {
      @Suppress("DEPRECATION")
      context?.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    }
  }

  private val precise: Boolean by lazy {
    Build.VERSION.SDK_INT >= 30 && vibrator?.areAllPrimitivesSupported(
      VibrationEffect.Composition.PRIMITIVE_TICK,
      VibrationEffect.Composition.PRIMITIVE_CLICK,
    ) == true
  }

  override fun definition() = ModuleDefinition {
    Name("Feel")

    Function("pulse") { kind: String ->
      Kind.entries.find { it.name.equals(kind, ignoreCase = true) }?.let { play(it) }
      Unit
    }
  }

  private fun play(kind: Kind) {
    val v = vibrator ?: return
    if (!v.hasVibrator()) return
    if (Build.VERSION.SDK_INT < 26) {
      @Suppress("DEPRECATION")
      v.vibrate(kind.ms)
      return
    }
    val effect = if (Build.VERSION.SDK_INT >= 30 && precise) {
      val primitive = if (kind == Kind.TICK || kind == Kind.SOFT) VibrationEffect.Composition.PRIMITIVE_TICK else VibrationEffect.Composition.PRIMITIVE_CLICK
      VibrationEffect.startComposition().addPrimitive(primitive, kind.scale).compose()
    } else {
      VibrationEffect.createOneShot(kind.ms, if (v.hasAmplitudeControl()) kind.level else VibrationEffect.DEFAULT_AMPLITUDE)
    }
    // As touch feedback, so the strength someone chose in their phone's settings is respected, including off.
    if (Build.VERSION.SDK_INT >= 33) v.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_TOUCH))
    else v.vibrate(effect)
  }
}
