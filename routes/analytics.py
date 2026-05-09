from flask import Blueprint, jsonify
from flask_login import login_required, current_user
from models.task import Task
import pandas as pd
import numpy as np
from datetime import datetime, timedelta

analytics_bp = Blueprint('analytics', __name__)


@analytics_bp.route('/summary', methods=['GET'])
@login_required
def summary():
    tasks = Task.query.filter_by(user_id=current_user.id).all()

    if not tasks:
        return jsonify({
            'success': True,
            'analytics': {
                'total_tasks': 0,
                'completed_tasks': 0,
                'pending_tasks': 0,
                'in_progress_tasks': 0,
                'cancelled_tasks': 0,
                'completion_percentage': 0.0,
                'priority_breakdown': {},
                'status_breakdown': {},
                'avg_tasks_per_day': 0.0,
                'most_common_priority': 'N/A',
                'overdue_tasks': 0,
            }
        })

    # Build DataFrame
    df = pd.DataFrame([t.to_dict() for t in tasks])
    df['created_at'] = pd.to_datetime(df['created_at'])
    df['updated_at'] = pd.to_datetime(df['updated_at'])

    # Core stats
    total = len(df)
    completed = int(np.sum(df['status'] == 'completed'))
    in_progress = int(np.sum(df['status'] == 'in_progress'))
    cancelled = int(np.sum(df['status'] == 'cancelled'))
    pending = int(np.sum(df['status'] == 'todo'))
    completion_pct = round(float(np.divide(completed, total) * 100), 2) if total > 0 else 0.0

    # Priority breakdown
    priority_counts = df['priority'].value_counts().to_dict()
    priority_counts = {k: int(v) for k, v in priority_counts.items()}

    # Status breakdown
    status_counts = df['status'].value_counts().to_dict()
    status_counts = {k: int(v) for k, v in status_counts.items()}

    # Avg tasks created per day
    date_range_days = max((df['created_at'].max() - df['created_at'].min()).days, 1)
    avg_per_day = round(float(np.divide(total, date_range_days)), 2)

    # Most common priority
    most_common_priority = df['priority'].mode()[0] if not df['priority'].empty else 'N/A'

    # Overdue tasks (due_date passed and not completed/cancelled)
    now = datetime.utcnow()
    overdue = 0
    for task in tasks:
        if task.due_date and task.due_date < now and task.status not in ('completed', 'cancelled'):
            overdue += 1

    # Weekly task creation trend (last 7 days)
    today = pd.Timestamp(datetime.utcnow().date())
    week_ago = today - pd.Timedelta(days=6)
    recent = df[df['created_at'].dt.normalize() >= week_ago]
    daily_counts = recent.groupby(recent['created_at'].dt.date).size()
    weekly_trend = {str(k): int(v) for k, v in daily_counts.items()}

    return jsonify({
        'success': True,
        'analytics': {
            'total_tasks': total,
            'completed_tasks': completed,
            'pending_tasks': pending,
            'in_progress_tasks': in_progress,
            'cancelled_tasks': cancelled,
            'completion_percentage': completion_pct,
            'priority_breakdown': priority_counts,
            'status_breakdown': status_counts,
            'avg_tasks_per_day': avg_per_day,
            'most_common_priority': most_common_priority,
            'overdue_tasks': overdue,
            'weekly_trend': weekly_trend,
        }
    })
