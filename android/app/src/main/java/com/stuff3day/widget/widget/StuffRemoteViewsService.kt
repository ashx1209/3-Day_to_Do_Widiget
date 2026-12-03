package com.stuff3day.widget.widget

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.text.SpannableString
import android.text.Spanned
import android.text.style.StrikethroughSpan
import android.view.View
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import com.stuff3day.widget.R
import com.stuff3day.widget.data.TaskItem
import com.stuff3day.widget.data.TaskRepository
import com.stuff3day.widget.data.WidgetBucket
import java.time.LocalDate

class StuffRemoteViewsService : RemoteViewsService() {
    override fun onGetViewFactory(intent: Intent): RemoteViewsFactory {
        return StuffRemoteViewsFactory(applicationContext)
    }
}

private sealed class WidgetRow {
    data class Header(val title: String, val dateLabel: String?) : WidgetRow()
    data class Task(val item: TaskItem, val isOverdue: Boolean) : WidgetRow()
    data class Hint(val text: String, val opensSomedayVault: Boolean = false) : WidgetRow()
}

private class StuffRemoteViewsFactory(
    private val context: Context
) : RemoteViewsService.RemoteViewsFactory {

    private val rows = mutableListOf<WidgetRow>()

    override fun onCreate() {
        loadData()
    }

    override fun onDataSetChanged() {
        loadData()
    }

    override fun onDestroy() {
        rows.clear()
    }

    override fun getCount(): Int = rows.size

    override fun getViewTypeCount(): Int = 3

    override fun getItemId(position: Int): Long = position.toLong()

    override fun hasStableIds(): Boolean = false

    override fun getLoadingView(): RemoteViews? = null

    override fun getViewAt(position: Int): RemoteViews {
        if (position !in rows.indices) {
            return RemoteViews(context.packageName, R.layout.widget_item_hint)
        }

        return when (val row = rows[position]) {
            is WidgetRow.Header -> {
                RemoteViews(context.packageName, R.layout.widget_item_header).apply {
                    setTextViewText(R.id.tv_section_title, row.title)
                    if (row.dateLabel != null) {
                        setViewVisibility(R.id.tv_section_date, View.VISIBLE)
                        setTextViewText(R.id.tv_section_date, row.dateLabel)
                    } else {
                        setViewVisibility(R.id.tv_section_date, View.GONE)
                    }
                }
            }

            is WidgetRow.Task -> {
                val task = row.item
                RemoteViews(context.packageName, R.layout.widget_item_task).apply {
                    setImageViewResource(R.id.iv_task_dot, task.color.drawableRes)

                    val displayText = if (row.isOverdue && task.dueDate != null) {
                        "${task.title}  (${TaskRepository.formatShortDate(task.dueDate)})"
                    } else {
                        task.title
                    }

                    if (task.completed) {
                        val spannable = SpannableString(displayText).apply {
                            setSpan(
                                StrikethroughSpan(),
                                0,
                                length,
                                Spanned.SPAN_EXCLUSIVE_EXCLUSIVE
                            )
                        }
                        setTextViewText(R.id.tv_task_title, spannable)
                        setTextColor(R.id.tv_task_title, Color.parseColor("#88CBD5E1"))
                    } else {
                        setTextViewText(R.id.tv_task_title, displayText)
                        setTextColor(R.id.tv_task_title, Color.parseColor("#F5FFFFFF"))
                    }

                    val fillIn = Intent().apply {
                        putExtra(StuffWidgetProvider.EXTRA_TASK_ID, task.id)
                    }
                    setOnClickFillInIntent(R.id.widget_task_row, fillIn)
                }
            }

            is WidgetRow.Hint -> {
                RemoteViews(context.packageName, R.layout.widget_item_hint).apply {
                    setTextViewText(R.id.tv_hint_text, row.text)
                    if (row.opensSomedayVault) {
                        val fillIn = Intent().apply {
                            putExtra(StuffWidgetProvider.EXTRA_OPEN_SOMEDAY_VAULT, true)
                        }
                        setOnClickFillInIntent(R.id.widget_hint_row, fillIn)
                    }
                }
            }
        }
    }

    private fun loadData() {
        rows.clear()
        val today = TaskRepository.todayDate()
        val all = TaskRepository.getAllTasks(context)

        val todayList = mutableListOf<TaskItem>()
        val tomorrowList = mutableListOf<TaskItem>()
        val dayAfterList = mutableListOf<TaskItem>()
        val somedayVisibleList = mutableListOf<TaskItem>()
        var hiddenFutureCount = 0

        for (task in all) {
            when (TaskRepository.classifyTask(task, today)) {
                WidgetBucket.TODAY -> todayList.add(task)
                WidgetBucket.TOMORROW -> tomorrowList.add(task)
                WidgetBucket.DAY_AFTER_TOMORROW -> dayAfterList.add(task)
                WidgetBucket.SOMEDAY_VISIBLE -> somedayVisibleList.add(task)
                WidgetBucket.SOMEDAY_HIDDEN_FUTURE -> hiddenFutureCount++
            }
        }

        val comparator = compareBy<TaskItem> { it.completed }
            .thenBy { it.dueDate ?: "9999-99-99" }
            .thenBy { it.createdAt }

        todayList.sortWith(comparator)
        tomorrowList.sortWith(comparator)
        dayAfterList.sortWith(comparator)
        somedayVisibleList.sortWith(comparator)

        // 1. TODAY
        rows.add(WidgetRow.Header("TODAY", TaskRepository.formatShortDate(today)))
        if (todayList.isEmpty()) {
            rows.add(WidgetRow.Hint("Nothing due today"))
        } else {
            for (t in todayList) {
                val overdue = t.dueDate != null && LocalDate.parse(t.dueDate).isBefore(today)
                rows.add(WidgetRow.Task(t, overdue))
            }
        }

        // 2. TOMORROW
        rows.add(WidgetRow.Header("TOMORROW", TaskRepository.formatShortDate(today.plusDays(1))))
        if (tomorrowList.isEmpty()) {
            rows.add(WidgetRow.Hint("Clear for tomorrow"))
        } else {
            for (t in tomorrowList) {
                rows.add(WidgetRow.Task(t, isOverdue = false))
            }
        }

        // 3. DAY AFTER TOMORROW
        rows.add(
            WidgetRow.Header(
                "DAY AFTER TOMORROW",
                TaskRepository.formatShortDate(today.plusDays(2))
            )
        )
        if (dayAfterList.isEmpty()) {
            rows.add(WidgetRow.Hint("Nothing scheduled yet"))
        } else {
            for (t in dayAfterList) {
                rows.add(WidgetRow.Task(t, isOverdue = false))
            }
        }

        // 4. SOMEDAY (only undated tasks; future-dated tasks stay hidden until 3 days prior)
        rows.add(WidgetRow.Header("SOMEDAY", null))
        if (somedayVisibleList.isEmpty()) {
            rows.add(WidgetRow.Hint("No undated someday tasks"))
        } else {
            for (t in somedayVisibleList) {
                rows.add(WidgetRow.Task(t, isOverdue = false))
            }
        }

        if (hiddenFutureCount > 0) {
            val plural = if (hiddenFutureCount == 1) "" else "s"
            rows.add(
                WidgetRow.Hint(
                    text = "+$hiddenFutureCount dated task$plural waiting for 3-day window",
                    opensSomedayVault = true
                )
            )
        }
    }
}
