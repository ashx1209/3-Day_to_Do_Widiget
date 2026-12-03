package com.stuff3day.widget.ui

import android.content.Intent
import android.graphics.Paint
import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity
import com.google.android.material.button.MaterialButton
import com.stuff3day.widget.R
import com.stuff3day.widget.data.TaskRepository
import com.stuff3day.widget.widget.StuffWidgetProvider
import android.widget.ImageView
import android.widget.TextView

class TaskActionActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        if (intent.getBooleanExtra(StuffWidgetProvider.EXTRA_OPEN_SOMEDAY_VAULT, false)) {
            startActivity(
                Intent(this, OrganizerActivity::class.java).apply {
                    putExtra(OrganizerActivity.EXTRA_INITIAL_TAB, OrganizerActivity.TAB_SOMEDAY)
                }
            )
            finish()
            return
        }

        val taskId = intent.getStringExtra(StuffWidgetProvider.EXTRA_TASK_ID)
        if (taskId.isNullOrBlank()) {
            finish()
            return
        }

        val task = TaskRepository.getTaskById(this, taskId)
        if (task == null) {
            finish()
            return
        }

        setContentView(R.layout.activity_task_action)

        val dotView = findViewById<ImageView>(R.id.iv_action_dot)
        val titleView = findViewById<TextView>(R.id.tv_action_title)
        val metaView = findViewById<TextView>(R.id.tv_action_meta)
        val completeBtn = findViewById<MaterialButton>(R.id.btn_action_complete)
        val editBtn = findViewById<MaterialButton>(R.id.btn_action_edit)
        val deleteBtn = findViewById<MaterialButton>(R.id.btn_action_delete)

        dotView.setImageResource(task.color.drawableRes)
        titleView.text = task.title
        if (task.completed) {
            titleView.paintFlags = titleView.paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
            titleView.alpha = 0.65f
            completeBtn.text = "Mark Incomplete"
        } else {
            completeBtn.text = "Completed"
        }

        val scheduleLabel = when (val due = task.dueDate) {
            null -> "Someday · No specific date"
            else -> {
                val diff = TaskRepository.daysUntil(due)
                when {
                    diff < 0L -> "Overdue · ${TaskRepository.formatShortDate(due)}"
                    diff == 0L -> "Today · ${TaskRepository.formatShortDate(due)}"
                    diff == 1L -> "Tomorrow · ${TaskRepository.formatShortDate(due)}"
                    diff == 2L -> "Day after tomorrow · ${TaskRepository.formatShortDate(due)}"
                    else -> "Scheduled · ${TaskRepository.formatShortDate(due)}"
                }
            }
        }
        metaView.text = scheduleLabel

        completeBtn.setOnClickListener {
            TaskRepository.toggleCompleted(this, task.id)
            StuffWidgetProvider.refreshAllWidgets(this)
            finish()
        }

        editBtn.setOnClickListener {
            startActivity(
                Intent(this, TaskEditActivity::class.java).apply {
                    putExtra(TaskEditActivity.EXTRA_TASK_ID, task.id)
                }
            )
            finish()
        }

        deleteBtn.setOnClickListener {
            TaskRepository.deleteTask(this, task.id)
            StuffWidgetProvider.refreshAllWidgets(this)
            finish()
        }
    }
}
