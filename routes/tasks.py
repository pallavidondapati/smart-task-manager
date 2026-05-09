from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from extensions import db
from models.task import Task
from datetime import datetime

tasks_bp = Blueprint('tasks', __name__)


def emit_task_update(event, data):
    """Emit WebSocket event to current user's room."""
    try:
        from app import socketio
        socketio.emit(event, data, room=f'user_{current_user.id}')
    except Exception:
        pass  # WebSocket is optional; don't crash REST calls


@tasks_bp.route('/', methods=['GET'])
@login_required
def get_tasks():
    status_filter = request.args.get('status')
    priority_filter = request.args.get('priority')
    search = request.args.get('search', '').strip()

    query = Task.query.filter_by(user_id=current_user.id)

    if status_filter:
        query = query.filter_by(status=status_filter)
    if priority_filter:
        query = query.filter_by(priority=priority_filter)
    if search:
        query = query.filter(Task.title.ilike(f'%{search}%'))

    tasks = query.order_by(Task.created_at.desc()).all()
    return jsonify({'success': True, 'tasks': [t.to_dict() for t in tasks], 'count': len(tasks)})


@tasks_bp.route('/', methods=['POST'])
@login_required
def add_task():
    data = request.get_json()

    if not data or not data.get('title', '').strip():
        return jsonify({'success': False, 'message': 'Title is required.'}), 400

    valid_priorities = ['low', 'medium', 'high', 'critical']
    valid_statuses = ['todo', 'in_progress', 'completed', 'cancelled']

    priority = data.get('priority', 'medium')
    status = data.get('status', 'todo')

    if priority not in valid_priorities:
        return jsonify({'success': False, 'message': f'Priority must be one of {valid_priorities}'}), 400
    if status not in valid_statuses:
        return jsonify({'success': False, 'message': f'Status must be one of {valid_statuses}'}), 400

    due_date = None
    if data.get('due_date'):
        try:
            due_date = datetime.fromisoformat(data['due_date'])
        except ValueError:
            return jsonify({'success': False, 'message': 'Invalid due_date format. Use ISO format.'}), 400

    task = Task(
        title=data['title'].strip(),
        description=data.get('description', '').strip(),
        priority=priority,
        status=status,
        due_date=due_date,
        user_id=current_user.id
    )

    db.session.add(task)
    db.session.commit()

    emit_task_update('task_added', {
        'message': f'New task added: {task.title}',
        'task': task.to_dict()
    })

    return jsonify({'success': True, 'message': 'Task created!', 'task': task.to_dict()}), 201


@tasks_bp.route('/<int:task_id>', methods=['GET'])
@login_required
def get_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=current_user.id).first()
    if not task:
        return jsonify({'success': False, 'message': 'Task not found.'}), 404
    return jsonify({'success': True, 'task': task.to_dict()})


@tasks_bp.route('/<int:task_id>', methods=['PUT'])
@login_required
def update_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=current_user.id).first()
    if not task:
        return jsonify({'success': False, 'message': 'Task not found.'}), 404

    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'No data provided.'}), 400

    valid_priorities = ['low', 'medium', 'high', 'critical']
    valid_statuses = ['todo', 'in_progress', 'completed', 'cancelled']

    if 'title' in data and data['title'].strip():
        task.title = data['title'].strip()
    if 'description' in data:
        task.description = data['description'].strip()
    if 'priority' in data:
        if data['priority'] not in valid_priorities:
            return jsonify({'success': False, 'message': f'Priority must be one of {valid_priorities}'}), 400
        task.priority = data['priority']
    if 'status' in data:
        if data['status'] not in valid_statuses:
            return jsonify({'success': False, 'message': f'Status must be one of {valid_statuses}'}), 400
        task.status = data['status']
    if 'due_date' in data:
        if data['due_date']:
            try:
                task.due_date = datetime.fromisoformat(data['due_date'])
            except ValueError:
                return jsonify({'success': False, 'message': 'Invalid due_date format.'}), 400
        else:
            task.due_date = None

    task.updated_at = datetime.utcnow()
    db.session.commit()

    emit_task_update('task_updated', {
        'message': f'Task updated: {task.title}',
        'task': task.to_dict()
    })

    return jsonify({'success': True, 'message': 'Task updated!', 'task': task.to_dict()})


@tasks_bp.route('/<int:task_id>', methods=['DELETE'])
@login_required
def delete_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=current_user.id).first()
    if not task:
        return jsonify({'success': False, 'message': 'Task not found.'}), 404

    title = task.title
    db.session.delete(task)
    db.session.commit()

    emit_task_update('task_deleted', {
        'message': f'Task deleted: {title}',
        'task_id': task_id
    })

    return jsonify({'success': True, 'message': f'Task "{title}" deleted.'})
