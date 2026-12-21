import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:mobile/core/models/domain_models.dart';
import 'package:mobile/core/theme/app_colors.dart';
import 'package:mobile/core/widgets/status_pill.dart';
import 'package:mobile/features/stock/stock_controller.dart';
import 'package:mobile/features/stock/widgets/movement_tile.dart';

/// Recent stock movements ledger + staff account & organization info.
class ActivityScreen extends StatelessWidget {
  const ActivityScreen({
    super.key,
    required this.user,
    required this.pharmacy,
    required this.stock,
    required this.onLogout,
  });

  final UserProfile user;
  final PharmacyInfo pharmacy;
  final StockController stock;
  final VoidCallback onLogout;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final timeFmt = DateFormat('MMM d, h:mm a');

    return Scaffold(
      backgroundColor: AppColors.ground,
      appBar: AppBar(
        title: const Text('Activity & Account'),
        actions: [
          TextButton.icon(
            onPressed: onLogout,
            icon: const Icon(Icons.logout_rounded, size: 18, color: Colors.white),
            label: const Text('Log out', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
      body: ListenableBuilder(
        listenable: stock,
        builder: (context, _) {
          return RefreshIndicator(
            color: AppColors.accent,
            onRefresh: stock.refreshAll,
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppColors.line),
                    boxShadow: AppColors.cardShadow,
                  ),
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 22,
                        backgroundColor: AppColors.accent,
                        foregroundColor: AppColors.onAccent,
                        child: Text(
                          _initials(user.fullName),
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              user.fullName,
                              style: theme.textTheme.titleSmall?.copyWith(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Text(
                              '${pharmacy.name} · ${pharmacy.currency}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: AppColors.muted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      StatusPill(label: pharmacy.role, tone: PillTone.accent),
                    ],
                  ),
                ),
                const SizedBox(height: 20),
                Text(
                  'Recent movements',
                  style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 10),
                if (stock.movements.isEmpty)
                  Container(
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(
                      color: AppColors.surface,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.line),
                    ),
                    child: Text(
                      'No stock movements recorded yet.',
                      textAlign: TextAlign.center,
                      style: theme.textTheme.bodySmall?.copyWith(color: AppColors.muted),
                    ),
                  )
                else
                  for (final movement in stock.movements) ...[
                    MovementTile(movement: movement, timeLabel: timeFmt.format(movement.createdAt)),
                    const SizedBox(height: 8),
                  ],
              ],
            ),
          );
        },
      ),
    );
  }

  static String _initials(String name) {
    final parts = name.trim().split(RegExp(r'\s+'));
    if (parts.isEmpty) return 'SH';
    if (parts.length == 1) return parts.first.substring(0, 1).toUpperCase();
    return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
  }
}
