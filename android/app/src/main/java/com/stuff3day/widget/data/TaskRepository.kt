package com.stuff3day.widget.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.UUID

object TaskRepository {

    private const val PREFS_NAME = "stuff_3day_prefs"
    private const val KEY_TASKS = "tasks_json"
    private const val KEY_SEEDED = "has_seeded_v1"

    private val shortDateFormatter: DateTimeFormatter = DateTimeFormatter.ofPattern("MMM d")

    fun todayDate(): LocalDate = LocalDate.now()

    fun formatShortDate(date: LocalDate): String = date.format(shortDateFormatter)

    fun formatShortDate(dateStr: String): String {
        return try {
            LocalDate.parse(dateStr).format(shortDateFormatter)
        } catch (_: Exception) {
            dateStr
        }
    }

    fun getEntryDate(dueDateStr: String): LocalDate {
        return LocalDate.parse(dueDateStr).minusDays(2)
    }

    fun daysUntil(targetDateStr: String, fromDate: LocalDate = todayDate()): Long {
        val target = LocalDate.parse(targetDateStr)
        return ChronoUnit.DAYS.between(fromDate, target)
    }

    /**
     * Core 3-day rolling horizon rule:
     * - diff <= 0 -> TODAY (includes overdue unfinished tasks)
     * - diff == 1 -> TOMORROW
     * - diff == 2 -> DAY_AFTER_TOMORROW
     * - diff >= 3 -> SOMEDAY_HIDDEN_FUTURE (hidden from widget until 2 days prior)
     * - dueDate == null -> SOMEDAY_VISIBLE (shown in SOMEDAY section)
     */
    fun classifyTask(task: TaskItem, fromDate: LocalDate = todayDate()): WidgetBucket {
        val due = task.dueDate ?: return WidgetBucket.SOMEDAY_VISIBLE
        val diff = try {
            ChronoUnit.DAYS.between(fromDate, LocalDate.parse(due))
        } catch (_: Exception) {
            return WidgetBucket.SOMEDAY_VISIBLE
        }
        return when {
            diff <= 0L -> WidgetBucket.TODAY
            diff == 1L -> WidgetBucket.TOMORROW
            diff == 2L -> WidgetBucket.DAY_AFTER_TOMORROW
            else -> WidgetBucket.SOMEDAY_HIDDEN_FUTURE
        }
    }

    @Synchronized
    fun getAllTasks(context: Context): List<TaskItem> {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        if (!prefs.getBoolean(KEY_SEEDED, false)) {
            val seeded = createStarterTasks()
            saveTasks(context, seeded)
            prefs.edit().putBoolean(KEY_SEEDED, true).apply()
            return seeded
        }

        val raw = prefs.getString(KEY_TASKS, "[]") ?: "[]"
        val list = mutableListOf<TaskItem>()
        try {
            val array = JSONArray(raw)
            for (i in 0 until array.length()) {
                val obj = array.getJSONObject(i)
                val due = if (obj.isNull("dueDate")) null else obj.optString("dueDate", "").ifBlank { null }
                list.add(
                    TaskItem(
                        id = obj.getString("id"),
                        title = obj.getString("title"),
                        notes = obj.optString("notes", ""),
                        completed = obj.optBoolean("completed", false),
                        color = DotColor.fromKey(obj.optString("color", "orange")),
                        dueDate = due,
                        createdAt = obj.optLong("createdAt", System.currentTimeMillis())
                    )
                )
            }
        } catch (_: Exception) {
            return emptyList()
        }
        return list
    }

    @Synchronized
    fun getTaskById(context: Context, id: String): TaskItem? {
        return getAllTasks(context).firstOrNull { it.id == id }
    }

    @Synchronized
    fun upsertTask(context: Context, task: TaskItem) {
        val current = getAllTasks(context).toMutableList()
        val idx = current.indexOfFirst { it.id == task.id }
        if (idx >= 0) {
            current[idx] = task
        } else {
            current.add(task)
        }
        saveTasks(context, current)
    }

    @Synchronized
    fun toggleCompleted(context: Context, id: String) {
        val current = getAllTasks(context).toMutableList()
        val idx = current.indexOfFirst { it.id == id }
        if (idx >= 0) {
            current[idx] = current[idx].copy(completed = !current[idx].completed)
            saveTasks(context, current)
        }
    }

    @Synchronized
    fun deleteTask(context: Context, id: String) {
        val filtered = getAllTasks(context).filterNot { it.id == id }
        saveTasks(context, filtered)
    }

    @Synchronized
    fun clearCompleted(context: Context) {
        val activeOnly = getAllTasks(context).filterNot { it.completed }
        saveTasks(context, activeOnly)
    }

    private fun saveTasks(context: Context, tasks: List<TaskItem>) {
        val array = JSONArray()
        for (task in tasks) {
            val obj = JSONObject().apply {
                put("id", task.id)
                put("title", task.title)
                put("notes", task.notes)
                put("completed", task.completed)
                put("color", task.color.key)
                if (task.dueDate != null) {
                    put("dueDate", task.dueDate)
                } else {
                    put("dueDate", JSONObject.NULL)
                }
                put("createdAt", task.createdAt)
            }
            array.put(obj)
        }
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_TASKS, array.toString())
            .apply()
    }

    private fun createStarterTasks(): List<TaskItem> {
        val today = LocalDate.now()
        val now = System.currentTimeMillis()
        return listOf(
            TaskItem(
                id = UUID.randomUUID().toString(),
                title = "You can edit a task by clicking on it",
                completed = true,
                color = DotColor.NEUTRAL,
                dueDate = today.toString(),
                createdAt = now
            ),
            TaskItem(
                id = UUID.randomUUID().toString(),
                title = "Click on the right edge of the widget to organize your tasks",
                completed = false,
                color = DotColor.ORANGE,
                dueDate = today.toString(),
                createdAt = now + 1
            ),
            TaskItem(
                id = UUID.randomUUID().toString(),
                title = "Realme service centre",
                completed = false,
                color = DotColor.LIME,
                dueDate = null,
                createdAt = now + 2
            ),
            TaskItem(
                id = UUID.randomUUID().toString(),
                title = "Future dated Someday task (auto-appears 3 days prior)",
                notes = "Stays hidden from widget until 2 days before its due date.",
                completed = false,
                color = DotColor.SKY,
                dueDate = today.plusDays(7).toString(),
                createdAt = now + 3
            )
        )
    }
}
