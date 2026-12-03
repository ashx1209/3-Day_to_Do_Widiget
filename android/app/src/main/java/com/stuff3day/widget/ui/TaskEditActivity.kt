package com.stuff3day.widget.ui

import android.app.DatePickerDialog
import android.graphics.Color
import android.os.Bundle
import android.widget.EditText
import android.widget.ImageButton
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import com.google.android.material.button.MaterialButton
import com.stuff3day.widget.R
import com.stuff3day.widget.data.DotColor
import com.stuff3day.widget.data.TaskItem
import com.stuff3day.widget.data.TaskRepository
import com.stuff3day.widget.widget.StuffWidgetProvider
import java.time.LocalDate
import java.util.UUID

class TaskEditActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_TASK_ID = "extra_task_id"
        const val EXTRA_DEFAULT_DUE_DATE = "extra_default_due_date"
    }

    private var existingTask: TaskItem? = null
    private var selectedDueDate: String? = null
    private var selectedColor: DotColor = DotColor.ORANGE

    private lateinit var etTitle: EditText
    private lateinit var etNotes: EditText
    private lateinit var tvRuleHint: TextView
    private lateinit var btnToday: MaterialButton
    private lateinit var btnTomorrow: MaterialButton
    private lateinit var btnDayAfter: MaterialButton
    private lateinit var btnSomeday: MaterialButton
    private lateinit var btnPickDate: MaterialButton
    private lateinit var colorButtons: Map<DotColor, ImageButton>

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_task_edit)

        val headerView = findViewById<TextView>(R.id.tv_edit_header)
        etTitle = findViewById(R.id.et_task_title)
        etNotes = findViewById(R.id.et_task_notes)
        tvRuleHint = findViewById(R.id.tv_date_rule_hint)
        btnToday = findViewById(R.id.btn_slot_today)
        btnTomorrow = findViewById(R.id.btn_slot_tomorrow)
        btnDayAfter = findViewById(R.id.btn_slot_day_after)
        btnSomeday = findViewById(R.id.btn_slot_someday)
        btnPickDate = findViewById(R.id.btn_pick_date)
        val btnClearDate = findViewById<MaterialButton>(R.id.btn_clear_date)
        val btnCancel = findViewById<MaterialButton>(R.id.btn_edit_cancel)
        val btnSave = findViewById<MaterialButton>(R.id.btn_edit_save)

        colorButtons = mapOf(
            DotColor.NEUTRAL to findViewById(R.id.btn_color_neutral),
            DotColor.ORANGE to findViewById(R.id.btn_color_orange),
            DotColor.LIME to findViewById(R.id.btn_color_lime),
            DotColor.SKY to findViewById(R.id.btn_color_sky),
            DotColor.AMBER to findViewById(R.id.btn_color_amber),
            DotColor.ROSE to findViewById(R.id.btn_color_rose)
        )

        val taskId = intent.getStringExtra(EXTRA_TASK_ID)
        existingTask = taskId?.let { TaskRepository.getTaskById(this, it) }

        if (existingTask != null) {
            val task = existingTask!!
            headerView.text = "Edit Task"
            etTitle.setText(task.title)
            etNotes.setText(task.notes)
            selectedDueDate = task.dueDate
            selectedColor = task.color
        } else {
            headerView.text = "New Task"
            val hasDefault = intent.hasExtra(EXTRA_DEFAULT_DUE_DATE)
            selectedDueDate = if (hasDefault) {
                intent.getStringExtra(EXTRA_DEFAULT_DUE_DATE)
            } else {
                TaskRepository.todayDate().toString()
            }
            selectedColor = if (selectedDueDate == null) DotColor.LIME else DotColor.ORANGE
        }

        val today = TaskRepository.todayDate()
        btnToday.setOnClickListener {
            selectedDueDate = today.toString()
            refreshScheduleUI()
        }
        btnTomorrow.setOnClickListener {
            selectedDueDate = today.plusDays(1).toString()
            refreshScheduleUI()
        }
        btnDayAfter.setOnClickListener {
            selectedDueDate = today.plusDays(2).toString()
            refreshScheduleUI()
        }
        btnSomeday.setOnClickListener {
            selectedDueDate = null
            refreshScheduleUI()
        }
        btnClearDate.setOnClickListener {
            selectedDueDate = null
            refreshScheduleUI()
        }

        btnPickDate.setOnClickListener {
            val seed = try {
                selectedDueDate?.let { LocalDate.parse(it) } ?: today.plusDays(5)
            } catch (_: Exception) {
                today.plusDays(5)
            }
            DatePickerDialog(
                this,
                { _, year, month, dayOfMonth ->
                    selectedDueDate = LocalDate.of(year, month + 1, dayOfMonth).toString()
                    refreshScheduleUI()
                },
                seed.year,
                seed.monthValue - 1,
                seed.dayOfMonth
            ).show()
        }

        for ((color, button) in colorButtons) {
            button.setOnClickListener {
                selectedColor = color
                refreshColorUI()
            }
        }

        btnCancel.setOnClickListener { finish() }

        btnSave.setOnClickListener {
            val title = etTitle.text.toString().trim()
            if (title.isEmpty()) {
                etTitle.error = "Please enter a task"
                return@setOnClickListener
            }

            val updated = existingTask?.copy(
                title = title,
                notes = etNotes.text.toString().trim(),
                color = selectedColor,
                dueDate = selectedDueDate
            ) ?: TaskItem(
                id = UUID.randomUUID().toString(),
                title = title,
                notes = etNotes.text.toString().trim(),
                completed = false,
                color = selectedColor,
                dueDate = selectedDueDate,
                createdAt = System.currentTimeMillis()
            )

            TaskRepository.upsertTask(this, updated)
            StuffWidgetProvider.refreshAllWidgets(this)
            finish()
        }

        refreshScheduleUI()
        refreshColorUI()
    }

    private fun refreshScheduleUI() {
        val today = TaskRepository.todayDate()
        val todayStr = today.toString()
        val tomorrowStr = today.plusDays(1).toString()
        val dayAfterStr = today.plusDays(2).toString()

        styleSlotButton(btnToday, selectedDueDate == todayStr)
        styleSlotButton(btnTomorrow, selectedDueDate == tomorrowStr)
        styleSlotButton(btnDayAfter, selectedDueDate == dayAfterStr)
        styleSlotButton(btnSomeday, selectedDueDate == null)

        val due = selectedDueDate
        if (due == null) {
            btnPickDate.text = "Pick Specific Date"
            tvRuleHint.text = "No date — appears in SOMEDAY on the widget."
        } else {
            btnPickDate.text = "Date: ${TaskRepository.formatShortDate(due)}"
            val diff = TaskRepository.daysUntil(due, today)
            tvRuleHint.text = when {
                diff < 0L -> "Past due (${TaskRepository.formatShortDate(due)}) — shown under TODAY."
                diff == 0L -> "Shown under TODAY on the widget."
                diff == 1L -> "Shown under TOMORROW on the widget."
                diff == 2L -> "Shown under DAY AFTER TOMORROW on the widget."
                else -> {
                    val entryDate = TaskRepository.getEntryDate(due)
                    val waitDays = diff - 2L
                    "Hidden from widget for $waitDays day(s) — auto-appears on ${TaskRepository.formatShortDate(entryDate)}."
                }
            }
        }
    }

    private fun styleSlotButton(button: MaterialButton, active: Boolean) {
        if (active) {
            button.setBackgroundColor(Color.parseColor("#FFFBBF24"))
            button.setTextColor(Color.parseColor("#FF0C0F14"))
        } else {
            button.setBackgroundColor(Color.TRANSPARENT)
            button.setTextColor(Color.parseColor("#FFE2E8F0"))
        }
    }

    private fun refreshColorUI() {
        for ((color, button) in colorButtons) {
            val isSelected = color == selectedColor
            button.alpha = if (isSelected) 1.0f else 0.4f
            button.scaleX = if (isSelected) 1.25f else 1.0f
            button.scaleY = if (isSelected) 1.25f else 1.0f
        }
    }
}
