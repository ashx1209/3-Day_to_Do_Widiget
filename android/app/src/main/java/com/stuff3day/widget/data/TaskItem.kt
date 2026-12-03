package com.stuff3day.widget.data

import com.stuff3day.widget.R

enum class DotColor(val key: String, val drawableRes: Int) {
    NEUTRAL("neutral", R.drawable.dot_neutral),
    ORANGE("orange", R.drawable.dot_orange),
    LIME("lime", R.drawable.dot_lime),
    SKY("sky", R.drawable.dot_sky),
    AMBER("amber", R.drawable.dot_amber),
    ROSE("rose", R.drawable.dot_rose);

    companion object {
        fun fromKey(key: String?): DotColor {
            return entries.firstOrNull { it.key == key } ?: ORANGE
        }
    }
}

enum class WidgetBucket {
    TODAY,
    TOMORROW,
    DAY_AFTER_TOMORROW,
    SOMEDAY_VISIBLE,
    SOMEDAY_HIDDEN_FUTURE
}

data class TaskItem(
    val id: String,
    val title: String,
    val notes: String = "",
    val completed: Boolean = false,
    val color: DotColor = DotColor.ORANGE,
    val dueDate: String? = null, // YYYY-MM-DD or null for undated Someday
    val createdAt: Long = System.currentTimeMillis()
)
