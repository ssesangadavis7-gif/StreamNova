import 'dart:convert';
import 'package:chewie/chewie.dart';
import 'package:material_ui/material_ui.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:video_player/video_player.dart';

// Android emulator reaches your computer at 10.0.2.2. Use your real API URL in production.
const api = String.fromEnvironment('API', defaultValue: 'http://10.0.2.2:4000');

void main() => runApp(const StreamNovaApp());

class StreamNovaApp extends StatelessWidget {
  const StreamNovaApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'StreamNova',
        debugShowCheckedModeBanner: false,
        theme: ThemeData.dark(useMaterial3: true).copyWith(
          scaffoldBackgroundColor: const Color(0xFF0A0E1A),
          colorScheme: ColorScheme.fromSeed(
              seedColor: const Color(0xFF6D4AFF), brightness: Brightness.dark),
        ),
        home: const HomePage(),
      );
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});
  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  List matches = [];
  bool loading = true, dataSaver = false;

  @override
  void initState() {
    super.initState();
    SharedPreferences.getInstance()
        .then((p) => setState(() => dataSaver = p.getBool('ds') ?? false));
    load();
  }

  Future<void> load() async {
    try {
      final r = await http.get(Uri.parse('$api/api/matches'));
      matches = jsonDecode(r.body);
    } catch (_) {
      matches = [];
    }
    if (mounted) setState(() => loading = false);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: const Text('StreamNova',
              style: TextStyle(fontWeight: FontWeight.w800)),
          actions: [
            Row(children: [
              const Text('Data Saver'),
              Switch(
                value: dataSaver,
                onChanged: (v) async {
                  setState(() => dataSaver = v);
                  (await SharedPreferences.getInstance()).setBool('ds', v);
                },
              ),
            ])
          ],
        ),
        body: loading
            ? const Center(child: CircularProgressIndicator())
            : RefreshIndicator(
                onRefresh: load,
                child: ListView.builder(
                  padding: const EdgeInsets.all(12),
                  itemCount: matches.length,
                  itemBuilder: (_, i) {
                    final m = matches[i];
                    return Card(
                      child: ListTile(
                        title: Text(
                            '${m['home']}  ${m['score'] ?? ''}  ${m['away']}'),
                        subtitle: Text(
                            '${m['sport']}${m['live'] == true ? '  • LIVE' : ''}'),
                        trailing: m['live'] == true
                            ? const Icon(Icons.play_circle_fill)
                            : null,
                        onTap: m['live'] == true
                            ? () => Navigator.push(
                                context,
                                MaterialPageRoute(
                                    builder: (_) => WatchPage(
                                        match: m, dataSaver: dataSaver)))
                            : null,
                      ),
                    );
                  },
                ),
              ),
      );
}

class WatchPage extends StatefulWidget {
  final Map match;
  final bool dataSaver;
  const WatchPage({super.key, required this.match, required this.dataSaver});
  @override
  State<WatchPage> createState() => _WatchPageState();
}

class _WatchPageState extends State<WatchPage> {
  ChewieController? chewie;
  VideoPlayerController? video;
  String msg = 'Loading stream…';
  final email = TextEditingController(), pass = TextEditingController();
  bool needLogin = false;

  @override
  void initState() {
    super.initState();
    start();
  }

  Future<void> start() async {
    final token =
        (await SharedPreferences.getInstance()).getString('token') ?? '';
    final r = await http.get(Uri.parse('$api/api/stream/${widget.match['id']}'),
        headers: {'Authorization': 'Bearer $token'});
    if (r.statusCode == 401)
      return setState(() {
        needLogin = true;
        msg = 'Log in to watch';
      });
    if (r.statusCode != 200)
      return setState(() => msg = 'No stream available for this match yet');
    final info = jsonDecode(r.body);
    if (info['type'] == 'embed')
      return setState(() => msg = 'This match plays on the StreamNova website');
    video = VideoPlayerController.networkUrl(Uri.parse(info['url']));
    await video!.initialize();
    chewie = ChewieController(videoPlayerController: video!, autoPlay: true);
    setState(() {
      needLogin = false;
      msg = '';
    });
  }

  Future<void> login(String kind) async {
    final r = await http.post(Uri.parse('$api/api/auth/$kind'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'email': email.text, 'password': pass.text}));
    final d = jsonDecode(r.body);
    if (d['token'] != null) {
      (await SharedPreferences.getInstance()).setString('token', d['token']);
      start();
    } else {
      setState(() => msg = d['error'] ?? 'Error');
    }
  }

  @override
  void dispose() {
    chewie?.dispose();
    video?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
            title: Text('${widget.match['home']} vs ${widget.match['away']}')),
        body: Column(children: [
          AspectRatio(
              aspectRatio: 16 / 9,
              child: chewie != null
                  ? Chewie(controller: chewie!)
                  : Center(child: Text(msg))),
          if (needLogin)
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(children: [
                TextField(
                    controller: email,
                    decoration: const InputDecoration(labelText: 'Email')),
                TextField(
                    controller: pass,
                    obscureText: true,
                    decoration: const InputDecoration(labelText: 'Password')),
                const SizedBox(height: 12),
                Row(children: [
                  Expanded(
                      child: FilledButton(
                          onPressed: () => login('login'),
                          child: const Text('Log in'))),
                  const SizedBox(width: 8),
                  Expanded(
                      child: OutlinedButton(
                          onPressed: () => login('register'),
                          child: const Text('Create account'))),
                ]),
              ]),
            ),
        ]),
      );
}
