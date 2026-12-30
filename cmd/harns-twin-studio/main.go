package main

import (
	"log"
	"os"

	"harns-platform/cmd/harns-twin-studio/app"
)

func main() {
	cmd := app.NewStudioCmd()
	if err := cmd.Execute(); err != nil {
		log.Printf("harns-twin-studio exited with error: %v", err)
		os.Exit(1)
	}
}
