import 'package:flutter_test/flutter_test.dart';
import 'package:getfly_todo/models/todo_task.dart';

void main() {
  group('TodoTask.fromJson', () {
    test('parses task fields and an optional due date', () {
      final task = TodoTask.fromJson({
        '_id': 'task-id',
        'title': 'Review assignment',
        'description': 'Check all requirements',
        'priority': 'High',
        'dueDate': '2026-12-19T10:30:00.000Z',
        'isCompleted': false,
      });

      expect(task.id, 'task-id');
      expect(task.title, 'Review assignment');
      expect(task.description, 'Check all requirements');
      expect(task.priority, 'High');
      expect(task.isCompleted, isFalse);
      expect(task.dueDate, DateTime.parse('2026-12-19T10:30:00.000Z'));
    });

    test('rejects task responses without their identifier or title', () {
      expect(
        () => TodoTask.fromJson({'_id': 'task-id'}),
        throwsFormatException,
      );
    });

    test('flags only incomplete tasks with past due dates as overdue', () {
      final dueDate = DateTime.now().subtract(const Duration(minutes: 1));
      final pending = TodoTask(
        id: 'pending',
        title: 'Pending',
        description: '',
        priority: 'Medium',
        isCompleted: false,
        dueDate: dueDate,
      );
      final completed = TodoTask(
        id: 'completed',
        title: 'Completed',
        description: '',
        priority: 'Medium',
        isCompleted: true,
        dueDate: dueDate,
      );

      expect(pending.isOverdue, isTrue);
      expect(completed.isOverdue, isFalse);
    });
  });
}
