import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:diusync_bus_tracker/main.dart';

void main() {
  testWidgets('DiuSyncBusApp smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const DiuSyncBusApp());
    expect(find.byType(MaterialApp), findsOneWidget);
  });
}
