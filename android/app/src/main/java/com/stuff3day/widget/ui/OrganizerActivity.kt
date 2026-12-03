package com.stuff3day.widget.ui

import android.content.Intent
import android.graphics.Color
import android.graphics.Paint
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.google.android.material.button.MaterialButton
import com.stuff3day.widget.R
import com.stuff3day.widget.data.TaskItem
import com.stuff3day.widget.data.TaskRepository
import com.stuff3day.widget.data.WidgetBucket
import com.stuff3day.widget.widget.StuffWidgetProvider
import java.time.LocalDate
import java.time.format.DateTimeFormatter

class OrganizerActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_INITIAL_TAB = "extra_initial_tab"
        const val TAB_HORIZON = "horizon"
        const val TAB_SOMEDAY = "someday"
    }

    private var activeTab = TAB_HORIZON
    private lateinit var recyclerView: RecyclerView
    private lateinit var btnTabHorizon: MaterialButton
    private lateinit var btnTabSomeday: MaterialButton
    private lateinit var btnClearDone: MaterialButton
    private lateinit var tvTodayHeader: TextView

    private val adapter = OrganizerAdapter(
        onEdit = { task ->
            startActivity(
                Intent(this, TaskEditActivity::class.java).apply {
                    putExtra(TaskEditActivity.EXTRA_TASK_ID, task.id)
                }
            )
        },
        onToggle = { task ->
            TaskRepository.toggleCompleted(this, task.id)
            StuffWidgetProvider.refreshAllWidgets(this)
            reloadList()
        },
        onDelete = { task ->
            TaskRepository.deleteTask(this, task.id)
            StuffWidgetProvider.refreshAllWidgets(this)
            reloadList()
        }
    )

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_organizer)

        activeTab = intent.getStringExtra(EXTRA_INITIAL_TAB) ?: TAB_HORIZON

        tvTodayHeader = findViewById(R.id.tv_organizer_today)
        recyclerView = findViewById(R.id.rv_organizer)
        btnTabHorizon = findViewById(R.id.btn_tab_horizon)
        btnTabSomeday = findViewById(R.id.btn_tab_someday)
        btnClearDone = findViewById(R.id.btn_clear_completed)
        val btnNewTask = findViewById<MaterialButton>(R.id.btn_new_task)

        recyclerView.layoutManager = LinearLayoutManager(this)
        recyclerView.adapter = adapter

        btnTabHorizon.setOnClickListener {
            activeTab = TAB_HORIZON
            reloadList()
        }

        btnTabSomeday.setOnClickListener {
            activeTab = TAB_SOMEDAY
            reloadList()
        }

        btnNewTask.setOnClickListener {
            val defaultDate = if (activeTab == TAB_SOMEDAY) null else TaskRepository.todayDate().toString()
            startActivity(
                Intent(this, TaskEditActivity::class.java).apply {
                    putExtra(TaskEditActivity.EXTRA_DEFAULT_DUE_DATE, defaultDate)
                }
            )
        }

        btnClearDone.setOnClickListener {
            TaskRepository.clearCompleted(this)
            StuffWidgetProvider.refreshAllWidgets(this)
            reloadList()
        }
    }

    override fun onResume() {
        super.onResume()
        reloadList()
    }

    private fun reloadList() {
        val today = TaskRepository.todayDate()
        val headerFormatter = DateTimeFormatter.ofPattern("EEEE, MMM d")
        tvTodayHeader.text = "Today is ${today.format(headerFormatter)}"

        val all = TaskRepository.getAllTasks(this)
        btnClearDone.visibility = if (all.any { it.completed }) View.VISIBLE else View.GONE

        styleTabs()

        val rows = mutableListOf<OrgRow>()
        val comparator = compareBy<TaskItem> { it.completed }
            .thenBy { it.dueDate ?: "9999-99-99" }
            .thenBy { it.createdAt }

        if (activeTab == TAB_HORIZON) {
            val todayList = mutableListOf<TaskItem>()
            val tomorrowList = mutableListOf<TaskItem>()
            val dayAfterList = mutableListOf<TaskItem>()

            for (t in all) {
                when (TaskRepository.classifyTask(t, today)) {
                    WidgetBucket.TODAY -> todayList.add(t)
                    WidgetBucket.TOMORROW -> tomorrowList.add(t)
                    WidgetBucket.DAY_AFTER_TOMORROW -> dayAfterList.add(t)
                    else -> {}
                }
            }

            todayList.sortWith(comparator)
            tomorrowList.sortWith(comparator)
            dayAfterList.sortWith(comparator)

            rows.add(OrgRow.Header("TODAY", TaskRepository.formatShortDate(today)))
            todayList.forEach { t ->
                val overdue = t.dueDate != null && LocalDate.parse(t.dueDate).isBefore(today)
                val sub = if (overdue && t.dueDate != null) {
                    "Overdue · Due ${TaskRepository.formatShortDate(t.dueDate)}"
                } else {
                    "Shown in Today"
                }
                rows.add(OrgRow.Task(t, sub))
            }

            rows.add(OrgRow.Header("TOMORROW", TaskRepository.formatShortDate(today.plusDays(1))))
            tomorrowList.forEach { t ->
                rows.add(OrgRow.Task(t, "Shown in Tomorrow"))
            }

            rows.add(OrgRow.Header("DAY AFTER TOMORROW", TaskRepository.formatShortDate(today.plusDays(2))))
            dayAfterList.forEach { t ->
                rows.add(OrgRow.Task(t, "Shown in Day After Tomorrow"))
            }
        } else {
            val futureList = mutableListOf<TaskItem>()
            val undatedList = mutableListOf<TaskItem>()

            for (t in all) {
                when (TaskRepository.classifyTask(t, today)) {
                    WidgetBucket.SOMEDAY_HIDDEN_FUTURE -> futureList.add(t)
                    WidgetBucket.SOMEDAY_VISIBLE -> undatedList.add(t)
                    else -> {}
                }
            }

            futureList.sortWith(comparator)
            undatedList.sortWith(comparator)

            rows.add(OrgRow.Header("WAITING FOR 3-DAY WINDOW", "${futureList.size} hidden"))
            futureList.forEach { t ->
                val due = t.dueDate!!
                val entry = TaskRepository.getEntryDate(due)
                val waitDays = TaskRepository.daysUntil(due, today) - 2L
                rows.add(
                    OrgRow.Task(
                        t,
                        "Due ${TaskRepository.formatShortDate(due)} · Enters widget ${TaskRepository.formatShortDate(entry)} (${waitDays}d)"
                    )
                )
            }

            rows.add(OrgRow.Header("UNDATED SOMEDAY (ON WIDGET)", "${undatedList.size} visible"))
            undatedList.forEach { t ->
                rows.add(OrgRow.Task(t, "Tap to assign a specific date"))
            }
        }

        adapter.submitList(rows)
    }

    private fun styleTabs() {
        val horizonActive = activeTab == TAB_HORIZON
        btnTabHorizon.setBackgroundColor(
            Color.parseColor(if (horizonActive) "#FFFBBF24" else "#FF1F2630")
        )
        btnTabHorizon.setTextColor(
            Color.parseColor(if (horizonActive) "#FF0C0F14" else "#FFE2E8F0")
        )
        btnTabSomeday.setBackgroundColor(
            Color.parseColor(if (!horizonActive) "#FFFBBF24" else "#FF1F2630")
        )
        btnTabSomeday.setTextColor(
            Color.parseColor(if (!horizonActive) "#FF0C0F14" else "#FFE2E8F0")
        )
    }
}

private sealed class OrgRow {
    data class Header(val title: String, val sub: String) : OrgRow()
    data class Task(val item: TaskItem, val subtitle: String) : OrgRow()
}

private class OrganizerAdapter(
    private val onEdit: (TaskItem) -> Unit,
    private val onToggle: (TaskItem) -> Unit,
    private val onDelete: (TaskItem) -> Unit
) : RecyclerView.Adapter<RecyclerView.ViewHolder>() {

    private val items = mutableListOf<OrgRow>()

    fun submitList(newItems: List<OrgRow>) {
        items.clear()
        items.addAll(newItems)
        notifyDataSetChanged()
    }

    override fun getItemViewType(position: Int): Int {
        return when (items[position]) {
            is OrgRow.Header -> 0
            is OrgRow.Task -> 1
        }
    }

    override fun getItemCount(): Int = items.size

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): RecyclerView.ViewHolder {
        val inflater = LayoutInflater.from(parent.context)
        return if (viewType == 0) {
            HeaderVH(inflater.inflate(R.layout.item_organizer_header, parent, false))
        } else {
            TaskVH(inflater.inflate(R.layout.item_organizer_task, parent, false))
        }
    }

    override fun onBindViewHolder(holder: RecyclerView.ViewHolder, position: Int) {
        when (val row = items[position]) {
            is OrgRow.Header -> (holder as HeaderVH).bind(row)
            is OrgRow.Task -> (holder as TaskVH).bind(row, onEdit, onToggle, onDelete)
        }
    }

    private class HeaderVH(view: View) : RecyclerView.ViewHolder(view) {
        private val tvTitle: TextView = view.findViewById(R.id.tv_org_section_title)
        private val tvSub: TextView = view.findViewById(R.id.tv_org_section_sub)

        fun bind(row: OrgRow.Header) {
            tvTitle.text = row.title
            tvSub.text = row.sub
        }
    }

    private class TaskVH(view: View) : RecyclerView.ViewHolder(view) {
        private val ivDot: ImageView = view.findViewById(R.id.iv_org_dot)
        private val tvTitle: TextView = view.findViewById(R.id.tv_org_title)
        private val tvSub: TextView = view.findViewById(R.id.tv_org_subtitle)
        private val btnToggle: MaterialButton = view.findViewById(R.id.btn_org_toggle)
        private val btnDelete: MaterialButton = view.findViewById(R.id.btn_org_delete)

        fun bind(
            row: OrgRow.Task,
            onEdit: (TaskItem) -> Unit,
            onToggle: (TaskItem) -> Unit,
            onDelete: (TaskItem) -> Unit
        ) {
            val task = row.item
            ivDot.setImageResource(task.color.drawableRes)
            tvTitle.text = task.title
            tvSub.text = row.subtitle

            if (task.completed) {
                tvTitle.paintFlags = tvTitle.paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
                tvTitle.alpha = 0.5f
                btnToggle.text = "Undo"
            } else {
                tvTitle.paintFlags = tvTitle.paintFlags and Paint.STRIKE_THRU_TEXT_FLAG.inv()
                tvTitle.alpha = 1.0f
                btnToggle.text = "Done"
            }

            itemView.setOnClickListener { onEdit(task) }
            btnToggle.setOnClickListener { onToggle(task) }
            btnDelete.setOnClickListener { onDelete(task) }
        }
    }
}
