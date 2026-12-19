class TodoTask {
  const TodoTask({
    required this.id,
    required this.title,
    required this.description,
    required this.priority,
    required this.isCompleted,
    this.dueDate,
  });

  final String id;
  final String title;
  final String description;
  final String priority;
  final bool isCompleted;
  final DateTime? dueDate;

  bool get isOverdue =>
      !isCompleted && dueDate != null && dueDate!.isBefore(DateTime.now());

  factory TodoTask.fromJson(Map<String, dynamic> json) {
    final id = json['_id'];
    final title = json['title'];
    if (id is! String || title is! String) {
      throw const FormatException('Task response is missing its ID or title.');
    }

    final dueDateValue = json['dueDate'];
    return TodoTask(
      id: id,
      title: title,
      description: json['description'] as String? ?? '',
      priority: json['priority'] as String? ?? 'Medium',
      isCompleted: json['isCompleted'] as bool? ?? false,
      dueDate: dueDateValue is String ? DateTime.tryParse(dueDateValue) : null,
    );
  }
}
