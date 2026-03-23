package main

import (
	"bufio"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/wailsapp/wails/v3/pkg/application"
)

type ScriptCleanerService struct {
	app *application.App
}

type RegexConfig struct {
	Name       string `json:"name"`
	Regex      string `json:"regex"`
	RemoveLine bool   `json:"removeLine"`
}

type Config struct {
	Regexes []RegexConfig `json:"regexes"`
}

func (g *ScriptCleanerService) LoadRegexes() ([]RegexConfig, error) {
	path := os.Getenv("JSON_PATH")
	if path == "" {
		cwd, err := os.Getwd()
		if err != nil {
			return []RegexConfig{}, err
		}
		path = filepath.Join(cwd, "config.json")
	}

	file, err := os.Open(path)
	if err != nil {
		if !errors.Is(err, os.ErrNotExist) {
			return []RegexConfig{}, err
		}
		defaults := Config{Regexes: []RegexConfig{
			{Name: "Before Semicolon", Regex: "(?i).*:", RemoveLine: false},
			{Name: "After Semicolon", Regex: "(?i):.*", RemoveLine: false},
			{Name: "Line Starting w/ Numbers", Regex: "^[0-9]+", RemoveLine: true},
		}}
		data, marshalErr := json.MarshalIndent(defaults, "", "  ")
		if marshalErr != nil {
			return []RegexConfig{}, marshalErr
		}
		if writeErr := os.WriteFile(path, data, 0644); writeErr != nil {
			return []RegexConfig{}, writeErr
		}
		return defaults.Regexes, nil
	}
	defer file.Close()

	var config Config
	if err = json.NewDecoder(file).Decode(&config); err != nil {
		return []RegexConfig{}, err
	}

	return config.Regexes, nil
}

func OpenFileDialogRaw(app *application.App) (string, error) {
	path, err := app.Dialog.OpenFile().
		SetTitle("Pick a Script").
		AddFilter("Text Files", "*.txt").
		PromptForSingleSelection()
	if err != nil {
		return "", err
	}

	return path, nil
}

func (g *ScriptCleanerService) OpenFileDialong() (string, error) {
	return OpenFileDialogRaw(g.app)
}

func (g *ScriptCleanerService) LoadScript(path string) (string, error) {
	// _, err := os.Stat(path)
	if _, err := os.Stat(path); errors.Is(err, os.ErrNotExist) {
		return "", errors.New("file not found")
	}

	content, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}

	return string(content), nil
}

func (g *ScriptCleanerService) SanitizeScript(script string, regexes []RegexConfig) string {
	type RegexAndOp struct {
		Regex      regexp.Regexp
		RemoveLine bool
	}
	var b strings.Builder

	reader := strings.NewReader(script)
	scanner := bufio.NewScanner(reader)

	regexObjects := make([]RegexAndOp, 0, len(regexes))
	for _, r := range regexes {
		regexObjects = append(regexObjects, RegexAndOp{
			Regex:      *regexp.MustCompile(r.Regex),
			RemoveLine: r.RemoveLine,
		})
	}

	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())

		include := true
		for _, r := range regexObjects {
			if r.RemoveLine && r.Regex.MatchString(line) {
				include = false
				break
			} else {
				line = r.Regex.ReplaceAllString(line, "")
			}
		}

		if include {
			line = strings.TrimSpace(line)

			if line != "" {
				b.WriteString(fmt.Sprintf("%s%s", line, "\n"))
			}
		}
	}

	return b.String()
}
